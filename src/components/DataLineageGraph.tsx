/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { GitCommit, Layers, ShieldAlert, Database, Filter } from 'lucide-react';
import { ETLPipelineRunRecord, LoanRecord } from '../types/credit';

interface DataLineageGraphProps {
  runRecord: ETLPipelineRunRecord;
  activeRecords: LoanRecord[];
}

type LineageFilterMode = 'ALL' | 'VALID_FLOW' | 'QUARANTINE_FLOW' | 'STAR_SCHEMA';

interface LineageNodeData {
  id: string;
  column: number; // 0 to 4
  rowOrder: number;
  title: string;
  subtitle: string;
  metricBadge: string;
  recordCount: number;
  category: 'SOURCE' | 'ETL' | 'DQ_PASS' | 'QUARANTINE' | 'MYSQL_3NF' | 'STAR_MART';
  sqlOrTransformSpec: string;
  schemaDetails: string;
  x?: number;
  y?: number;
}

interface LineageLinkData {
  id: string;
  source: string;
  target: string;
  recordVolume: number;
  label: string;
  flowType: 'PRIMARY' | 'UPSERT_DELTA' | 'QUARANTINE' | 'MART_SYNC';
}

export const DataLineageGraph: React.FC<DataLineageGraphProps> = ({
  runRecord,
  activeRecords,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [filterMode, setFilterMode] = useState<LineageFilterMode>('ALL');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('node_load_router');

  const distinctCustomers = useMemo(
    () => new Set(activeRecords.map((r) => r.customer_id)).size,
    [activeRecords]
  );
  const totalRepaymentRows = useMemo(
    () => activeRecords.reduce((s, r) => s + r.repayment_history.length, 0),
    [activeRecords]
  );

  // Build dynamic nodes & links from the live ETLPipelineRunRecord and warehouse state
  const { nodes, links } = useMemo(() => {
    const extracted = runRecord.extractedRows;
    const valid = runRecord.transformedRows;
    const rejected = runRecord.rejectedRows;
    const inserted = runRecord.insertedRows;
    const updated = runRecord.updatedRows;
    const skipped = runRecord.unchangedSkippedRows;
    const activeTotal = activeRecords.length;

    const extractDuration =
      runRecord.stageLogs.find((s) => s.stage === 'EXTRACT')?.durationMs ?? 1.2;
    const transformDuration =
      runRecord.stageLogs.find((s) => s.stage === 'TRANSFORM')?.durationMs ?? 2.4;
    const validateDuration =
      runRecord.stageLogs.find((s) => s.stage === 'VALIDATE')?.durationMs ?? 1.5;
    const loadDuration =
      runRecord.stageLogs.find((s) => s.stage === 'LOAD')?.durationMs ?? 2.1;

    const nodeList: LineageNodeData[] = [
      // Column 0: Uploaded CSV Source
      {
        id: 'node_csv_source',
        column: 0,
        rowOrder: 0,
        title: 'CSV Upload Feed',
        subtitle: runRecord.fileName,
        metricBadge: `${extracted} raw rows`,
        recordCount: extracted,
        category: 'SOURCE',
        sqlOrTransformSpec: `SHA-256 Checksum: ${runRecord.fileChecksum} · Extract latency: ${extractDuration}ms`,
        schemaDetails:
          'Raw CSV stream parsed across 12 required lending & borrower columns.',
      },

      // Column 1: ETL Transform & Normalization
      {
        id: 'node_etl_transform',
        column: 1,
        rowOrder: 0,
        title: 'Pandas / TS Transform',
        subtitle: `Imputed: ${runRecord.missingValuesImputed} · Dedup: ${runRecord.duplicateKeysRemoved}`,
        metricBadge: `${extracted} processed (${transformDuration}ms)`,
        recordCount: extracted,
        category: 'ETL',
        sqlOrTransformSpec:
          'Standardizes ISO-8601 dates, imputes missing borrower_name, deduplicates loan_id, derives Grades A–G.',
        schemaDetails:
          'Enriches raw fields with Monthly Installment, Rule Risk Score (0-100), and 5-Factor Logistic PD.',
      },

      // Column 2: 6-Gate Data Quality Engine & Quarantine Split
      {
        id: 'node_dq_validator',
        column: 2,
        rowOrder: 0,
        title: '6-Gate DQ Validator',
        subtitle: 'Completeness · Uniqueness · Bounds',
        metricBadge: `${valid} valid (${validateDuration}ms)`,
        recordCount: valid,
        category: 'DQ_PASS',
        sqlOrTransformSpec:
          'CHECK (credit_score BETWEEN 300 AND 900 AND principal_amount > 0 AND debt_to_income BETWEEN 0 AND 100)',
        schemaDetails:
          'Evaluates DQ-01 through DQ-06 and logs pass rates to `data_quality_results`.',
      },
      {
        id: 'node_quarantine',
        column: 2,
        rowOrder: 1,
        title: 'Quarantine Inspector',
        subtitle:
          rejected > 0
            ? 'Blocked invalid / duplicate rows'
            : '0 rows rejected (Clean Pass)',
        metricBadge: `${rejected} quarantined`,
        recordCount: rejected,
        category: 'QUARANTINE',
        sqlOrTransformSpec:
          'Dead-letter isolation for rows failing primary key, numeric type, or credit score domain gates.',
        schemaDetails:
          'Retains CSV row number, raw payload, and exact failure reason for audit remediation.',
      },

      // Column 3: Incremental CDC / Load Router
      {
        id: 'node_load_router',
        column: 3,
        rowOrder: 0,
        title:
          runRecord.mode === 'INCREMENTAL_UPSERT'
            ? 'Incremental CDC Upsert'
            : 'Full Truncate & Load',
        subtitle: `+${inserted} new · ${updated} upd · ${skipped} skip`,
        metricBadge: `${inserted + updated} committed (${loadDuration}ms)`,
        recordCount: Math.max(inserted + updated, valid),
        category: 'ETL',
        sqlOrTransformSpec:
          'INSERT INTO loans (...) VALUES (...) ON DUPLICATE KEY UPDATE outstanding_balance = VALUES(outstanding_balance)',
        schemaDetails: `Compares incoming batch against existing warehouse by loan_id business hash (${runRecord.mode}).`,
      },

      // Column 4: Final MySQL 3NF & Star-Schema Tables
      {
        id: 'node_tbl_customers',
        column: 4,
        rowOrder: 0,
        title: 'customers (3NF)',
        subtitle: 'PK: customer_id VARCHAR(32)',
        metricBadge: `${distinctCustomers.toLocaleString()} borrowers`,
        recordCount: distinctCustomers,
        category: 'MYSQL_3NF',
        sqlOrTransformSpec:
          'Normalized borrower entity storing credit_score, debt_to_income, annual_income, customer_segment, region.',
        schemaDetails:
          'Indexed on (customer_segment, region) and uk_anonymized_borrower_id.',
      },
      {
        id: 'node_tbl_loans',
        column: 4,
        rowOrder: 1,
        title: 'loans & credit_risk',
        subtitle: 'PK: loan_id · FK: customer_id',
        metricBadge: `${activeTotal.toLocaleString()} facilities`,
        recordCount: activeTotal,
        category: 'MYSQL_3NF',
        sqlOrTransformSpec:
          'Core facility & risk tables storing principal, exposure, DPD, Grade (A–G), Rule Score & Logistic PD.',
        schemaDetails:
          'Foreign key customer_id REFERENCES customers(customer_id) with composite grade/status indexes.',
      },
      {
        id: 'node_tbl_repayments',
        column: 4,
        rowOrder: 2,
        title: 'repayments & txns',
        subtitle: 'PK: repayment_id · FK: loan_id',
        metricBadge: `${totalRepaymentRows.toLocaleString()} schedules`,
        recordCount: totalRepaymentRows,
        category: 'MYSQL_3NF',
        sqlOrTransformSpec:
          '12-month installment billing and transaction ledger tracking scheduled vs actual paid amounts.',
        schemaDetails:
          'Supports cumulative repayment rate (96.7%) and DPD aging bucket rollups.',
      },
      {
        id: 'node_tbl_star_fact',
        column: 4,
        rowOrder: 3,
        title: 'fact_loan_performance',
        subtitle: 'Kimball Star-Schema Fact',
        metricBadge: `${activeTotal.toLocaleString()} OLAP rows`,
        recordCount: activeTotal,
        category: 'STAR_MART',
        sqlOrTransformSpec:
          'Dimensional Star-Schema Fact table joined to dim_customer, dim_loan_grade, and dim_date.',
        schemaDetails:
          'Powers Power BI DirectQuery feed (/api/powerbi/star-schema-feed) and executive reports.',
      },
    ];

    const linkList: LineageLinkData[] = [
      {
        id: 'link_csv_to_transform',
        source: 'node_csv_source',
        target: 'node_etl_transform',
        recordVolume: extracted,
        label: `${extracted} raw rows`,
        flowType: 'PRIMARY',
      },
      {
        id: 'link_transform_to_dq',
        source: 'node_etl_transform',
        target: 'node_dq_validator',
        recordVolume: valid,
        label: `${valid} clean`,
        flowType: 'PRIMARY',
      },
      {
        id: 'link_transform_to_quarantine',
        source: 'node_etl_transform',
        target: 'node_quarantine',
        recordVolume: rejected,
        label: `${rejected} rejected`,
        flowType: 'QUARANTINE',
      },
      {
        id: 'link_dq_to_loader',
        source: 'node_dq_validator',
        target: 'node_load_router',
        recordVolume: valid,
        label: `${valid} validated`,
        flowType: 'UPSERT_DELTA',
      },
      {
        id: 'link_loader_to_customers',
        source: 'node_load_router',
        target: 'node_tbl_customers',
        recordVolume: distinctCustomers,
        label: `${distinctCustomers} customers`,
        flowType: 'PRIMARY',
      },
      {
        id: 'link_loader_to_loans',
        source: 'node_load_router',
        target: 'node_tbl_loans',
        recordVolume: activeTotal,
        label: `${activeTotal} loans`,
        flowType: 'UPSERT_DELTA',
      },
      {
        id: 'link_loader_to_repayments',
        source: 'node_load_router',
        target: 'node_tbl_repayments',
        recordVolume: activeTotal,
        label: `${totalRepaymentRows} schedules`,
        flowType: 'PRIMARY',
      },
      {
        id: 'link_loader_to_star',
        source: 'node_load_router',
        target: 'node_tbl_star_fact',
        recordVolume: activeTotal,
        label: `${activeTotal} fact rows`,
        flowType: 'MART_SYNC',
      },
    ];

    return { nodes: nodeList, links: linkList };
  }, [runRecord, activeRecords, distinctCustomers, totalRepaymentRows]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || nodes[0],
    [nodes, selectedNodeId]
  );

  // Render D3.js Data Lineage Graph
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const width = 1120;
    const height = 430;
    const nodeWidth = 188;
    const nodeHeight = 74;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    // Column X coordinates across the 1120px viewBox
    const colX = [24, 248, 472, 696, 908];

    // Compute exact (x, y) coordinates per node
    const positionedNodes: Map<string, LineageNodeData & { x: number; y: number }> =
      new Map();

    const colGroups = d3.group(nodes, (d) => d.column);
    colGroups.forEach((colNodes, colIdx) => {
      const x = colX[colIdx] ?? 24;
      const count = colNodes.length;
      const totalColHeight = count * nodeHeight + (count - 1) * 22;
      const startY = Math.max(28, (height - totalColHeight) / 2);

      colNodes.forEach((node, idx) => {
        positionedNodes.set(node.id, {
          ...node,
          x,
          y: startY + idx * (nodeHeight + 22),
        });
      });
    });

    // Definitions for subtle arrowhead markers and gradients
    const defs = svg.append('defs');

    const createMarker = (id: string, color: string) => {
      defs
        .append('marker')
        .attr('id', id)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 8)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', color);
    };

    createMarker('arrow-primary', '#1D4ED8');
    createMarker('arrow-teal', '#0D9488');
    createMarker('arrow-quarantine', '#DC2626');
    createMarker('arrow-muted', '#CBD5E1');

    // Column Stage Headers
    const stageHeaders = [
      { col: 0, label: '01. SOURCE CSV FEED' },
      { col: 1, label: '02. PANDAS / TS TRANSFORM' },
      { col: 2, label: '03. 6-GATE DQ & QUARANTINE' },
      { col: 3, label: '04. INCREMENTAL CDC LOAD' },
      { col: 4, label: '05. MYSQL 3NF & STAR MART' },
    ];

    const headerGroup = svg.append('g').attr('class', 'lineage-headers');
    stageHeaders.forEach((h) => {
      headerGroup
        .append('text')
        .attr('x', colX[h.col] + nodeWidth / 2)
        .attr('y', 16)
        .attr('text-anchor', 'middle')
        .attr('fill', '#64748B')
        .attr('font-size', '10px')
        .attr('font-weight', '700')
        .attr('letter-spacing', '0.06em')
        .text(h.label);
    });

    // Scale for link stroke thickness based on record volume
    const maxVol = Math.max(...links.map((l) => l.recordVolume), 1);
    const strokeScale = d3
      .scaleLinear()
      .domain([0, maxVol])
      .range([2, 6.5])
      .clamp(true);

    const linkGenerator = d3
      .linkHorizontal<
        unknown,
        { x: number; y: number }
      >()
      .x((d) => d.x)
      .y((d) => d.y);

    // Determine if a link is highlighted under the active filter mode and selected node
    const isLinkHighlighted = (l: LineageLinkData): boolean => {
      if (filterMode === 'VALID_FLOW' && l.flowType === 'QUARANTINE') {
        return false;
      }
      if (filterMode === 'QUARANTINE_FLOW') {
        return (
          l.id === 'link_csv_to_transform' ||
          l.id === 'link_transform_to_quarantine'
        );
      }
      if (filterMode === 'STAR_SCHEMA') {
        return (
          l.id === 'link_csv_to_transform' ||
          l.id === 'link_transform_to_dq' ||
          l.id === 'link_dq_to_loader' ||
          l.id === 'link_loader_to_star'
        );
      }
      return true;
    };

    // Draw Cubic Bezier Lineage Links
    const linksGroup = svg.append('g').attr('class', 'lineage-links');

    links.forEach((link) => {
      const src = positionedNodes.get(link.source);
      const tgt = positionedNodes.get(link.target);
      if (!src || !tgt) return;

      const sourcePt = {
        x: src.x + nodeWidth,
        y: src.y + nodeHeight / 2,
      };
      const targetPt = {
        x: tgt.x - 4,
        y: tgt.y + nodeHeight / 2,
      };

      const pathData = linkGenerator({
        source: sourcePt,
        target: targetPt,
      });

      const active = isLinkHighlighted(link);
      const isConnectedToSelected =
        link.source === selectedNodeId || link.target === selectedNodeId;

      let strokeColor = '#1D4ED8';
      let markerId = 'url(#arrow-primary)';
      if (link.flowType === 'QUARANTINE') {
        strokeColor = link.recordVolume > 0 ? '#DC2626' : '#94A3B8';
        markerId =
          link.recordVolume > 0
            ? 'url(#arrow-quarantine)'
            : 'url(#arrow-muted)';
      } else if (link.flowType === 'MART_SYNC') {
        strokeColor = '#0D9488';
        markerId = 'url(#arrow-teal)';
      }

      if (!active) {
        strokeColor = '#E2E8F0';
        markerId = 'url(#arrow-muted)';
      }

      // Base path
      linksGroup
        .append('path')
        .attr('d', pathData || '')
        .attr('fill', 'none')
        .attr('stroke', strokeColor)
        .attr(
          'stroke-width',
          link.recordVolume === 0 ? 1.5 : strokeScale(link.recordVolume)
        )
        .attr(
          'stroke-opacity',
          !active ? 0.25 : isConnectedToSelected ? 0.95 : 0.65
        )
        .attr(
          'stroke-dasharray',
          link.flowType === 'QUARANTINE' && link.recordVolume === 0
            ? '4 4'
            : 'none'
        )
        .attr('marker-end', markerId);

      // Edge Volume Label Pill at Midpoint
      if (active) {
        const midX = (sourcePt.x + targetPt.x) / 2;
        const midY = (sourcePt.y + targetPt.y) / 2 - 6;

        linksGroup
          .append('text')
          .attr('x', midX)
          .attr('y', midY)
          .attr('text-anchor', 'middle')
          .attr(
            'fill',
            link.flowType === 'QUARANTINE' && link.recordVolume > 0
              ? '#B91C1C'
              : '#475569'
          )
          .attr('font-family', 'JetBrains Mono, monospace')
          .attr('font-size', '9.5px')
          .attr('font-weight', '600')
          .text(link.label);
      }
    });

    // Draw Interactive Nodes
    const nodesGroup = svg.append('g').attr('class', 'lineage-nodes');

    positionedNodes.forEach((node) => {
      const isSelected = node.id === selectedNodeId;

      let borderColor = '#CBD5E1';
      let headerAccentColor = '#1D4ED8';
      let badgeColor = '#0F172A';
      let fillBg = '#FFFFFF';

      if (node.category === 'QUARANTINE') {
        borderColor = node.recordCount > 0 ? '#FCA5A5' : '#E2E8F0';
        headerAccentColor = node.recordCount > 0 ? '#DC2626' : '#64748B';
        badgeColor = node.recordCount > 0 ? '#B91C1C' : '#64748B';
        fillBg = node.recordCount > 0 ? '#FEF2F2' : '#F8FAFC';
      } else if (node.category === 'STAR_MART') {
        borderColor = '#99F6E4';
        headerAccentColor = '#0D9488';
        badgeColor = '#0F766E';
        fillBg = '#F0FDFA';
      } else if (node.category === 'DQ_PASS') {
        borderColor = '#A7F3D0';
        headerAccentColor = '#059669';
        badgeColor = '#047857';
      } else if (node.category === 'MYSQL_3NF') {
        borderColor = '#BFDBFE';
        headerAccentColor = '#1D4ED8';
        badgeColor = '#1E3A8A';
      }

      if (isSelected) {
        borderColor = '#0F172A';
      }

      const g = nodesGroup
        .append('g')
        .attr('transform', `translate(${node.x}, ${node.y})`)
        .style('cursor', 'pointer')
        .on('click', () => {
          setSelectedNodeId(node.id);
        });

      // Card Rectangle
      g.append('rect')
        .attr('width', nodeWidth)
        .attr('height', nodeHeight)
        .attr('rx', 10)
        .attr('ry', 10)
        .attr('fill', fillBg)
        .attr('stroke', borderColor)
        .attr('stroke-width', isSelected ? 2.2 : 1.2);

      // Top Subtle Accent Line inside node
      g.append('line')
        .attr('x1', 12)
        .attr('y1', 0)
        .attr('x2', nodeWidth - 12)
        .attr('y2', 0)
        .attr('stroke', headerAccentColor)
        .attr('stroke-width', isSelected ? 3 : 2);

      // Node Title
      g.append('text')
        .attr('x', 12)
        .attr('y', 22)
        .attr('fill', '#0F172A')
        .attr('font-size', '11.5px')
        .attr('font-weight', '700')
        .text(node.title);

      // Node Subtitle
      g.append('text')
        .attr('x', 12)
        .attr('y', 39)
        .attr('fill', '#64748B')
        .attr('font-family', 'JetBrains Mono, monospace')
        .attr('font-size', '9.5px')
        .text(
          node.subtitle.length > 26
            ? `${node.subtitle.slice(0, 25)}…`
            : node.subtitle
        );

      // Node Live Record Metric Counter
      g.append('text')
        .attr('x', 12)
        .attr('y', 59)
        .attr('fill', badgeColor)
        .attr('font-family', 'JetBrains Mono, monospace')
        .attr('font-size', '10.5px')
        .attr('font-weight', '700')
        .text(node.metricBadge);
    });
  }, [nodes, links, filterMode, selectedNodeId]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      {/* Header & Lineage Path Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs font-semibold text-[#1D4ED8] mb-0.5">
            Interactive D3.js Data Lineage &amp; Record Flow Topology
          </div>
          <h2 className="text-base font-bold text-[#0F172A] font-display">
            Dynamic CSV-to-MySQL &amp; Star-Schema Record Lineage Graph ({runRecord.runId})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Maps live record volumes from <span className="font-mono text-slate-800">{runRecord.fileName}</span> through Pandas/TS transformation, 6-gate DQ validation, and Incremental CDC Upsert into target MySQL 3NF &amp; Star-Schema tables. Click any node to inspect its SQL/transformation contract.
          </p>
        </div>

        {/* Interactive Lineage Path Filter Controls */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200 shrink-0">
          {[
            { id: 'ALL' as LineageFilterMode, label: 'All Lineage Paths' },
            { id: 'VALID_FLOW' as LineageFilterMode, label: 'Validated 3NF Flow' },
            { id: 'STAR_SCHEMA' as LineageFilterMode, label: 'Star-Schema OLAP Flow' },
            { id: 'QUARANTINE_FLOW' as LineageFilterMode, label: 'Quarantine Split' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive D3.js SVG Canvas */}
      <div className="w-full overflow-x-auto bg-slate-50/70 border border-slate-200 rounded-xl p-3">
        <svg
          ref={svgRef}
          viewBox="0 0 1120 430"
          className="w-full min-w-[920px] h-auto select-none"
          role="img"
          aria-label="D3.js Data Lineage Graph from CSV Ingestion to MySQL Storage Tables"
        />
      </div>

      {/* Selected Node Technical Lineage Inspector */}
      {selectedNode && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-slate-200 text-xs">
          <div className="lg:col-span-4 space-y-1">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Selected Lineage Node
            </div>
            <div className="text-sm font-bold text-[#0F172A] font-display flex items-center gap-2">
              <span>{selectedNode.title}</span>
              <span className="text-xs font-mono text-[#1D4ED8]">
                ({selectedNode.metricBadge})
              </span>
            </div>
            <div className="text-xs text-slate-500 font-mono">
              {selectedNode.subtitle}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-1">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Transformation / SQL Execution Contract
            </div>
            <div className="font-mono text-[11px] text-slate-800 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
              {selectedNode.sqlOrTransformSpec}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-1">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Schema &amp; Governance Specification
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {selectedNode.schemaDetails}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
