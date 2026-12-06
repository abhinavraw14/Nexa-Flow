import { useState } from 'react';
import { Card, Space, Spin, Tag, Typography } from 'antd';
import { useMoney } from '@/settings';
import { selectMoneyFormat } from '@/redux/settings/selectors';
import { useSelector } from 'react-redux';

const { Text } = Typography;

export interface TrendPoint {
  key: string;
  label: string;
  invoiced: number;
  collected: number;
  quoted: number;
}

interface RevenueTrendChartProps {
  data: TrendPoint[];
  isLoading?: boolean;
}

export default function RevenueTrendChart({ data = [], isLoading = false }: RevenueTrendChartProps) {
  const { moneyFormatter } = useMoney();
  const money_format_settings: any = useSelector(selectMoneyFormat);
  const currency_code = money_format_settings?.default_currency_code;

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [showQuoted, setShowQuoted] = useState(true);

  const width = 680;
  const height = 250;
  const padLeft = 56;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    100,
    ...data.flatMap((d) => [d.invoiced || 0, d.collected || 0, showQuoted ? d.quoted || 0 : 0])
  );

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t));
  const stepX = data.length > 0 ? plotW / data.length : plotW;
  const barW = Math.max(6, Math.min(20, stepX * (showQuoted ? 0.24 : 0.34)));

  const hoveredPoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <Card
      className="shadow"
      style={{ borderRadius: 14, height: '100%' }}
      styles={{ body: { padding: '20px 22px' } }}
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>Revenue vs Collections Trend</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Invoiced revenue compared against real cash collected &amp; quoted pipeline
            </Text>
          </div>
          <Space size={6}>
            <Tag color="geekblue" style={{ margin: 0 }}>Invoiced</Tag>
            <Tag color="green" style={{ margin: 0 }}>Collected</Tag>
            <Tag
              color={showQuoted ? 'cyan' : 'default'}
              style={{ margin: 0, cursor: 'pointer' }}
              onClick={() => setShowQuoted((v) => !v)}
            >
              {showQuoted ? 'Quoted (On)' : 'Quoted (Off)'}
            </Tag>
          </Space>
        </div>
      }
    >
      {isLoading ? (
        <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Spin />
        </div>
      ) : data.length === 0 ? (
        <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94A3B8' }}>
          No trend data in selected window
        </div>
      ) : (
        <div style={{ position: 'relative' }}>
          {hoveredPoint && (
            <div
              data-testid="trend-tooltip"
              style={{
                position: 'absolute',
                top: 4,
                right: 12,
                background: '#0F172A',
                color: '#F8FAFC',
                padding: '8px 12px',
                borderRadius: 10,
                fontSize: 12,
                zIndex: 5,
                boxShadow: '0 8px 20px rgba(15,23,42,0.2)',
                pointerEvents: 'none',
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{hoveredPoint.label}</div>
              <div>Invoiced: {moneyFormatter({ amount: hoveredPoint.invoiced, currency_code })}</div>
              <div style={{ color: '#6EE7B7' }}>
                Collected: {moneyFormatter({ amount: hoveredPoint.collected, currency_code })}
              </div>
              {showQuoted && (
                <div style={{ color: '#67E8F9' }}>
                  Quoted: {moneyFormatter({ amount: hoveredPoint.quoted, currency_code })}
                </div>
              )}
            </div>
          )}

          <svg
            viewBox={`0 0 ${width} ${height}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label="Revenue vs Collections Trend Chart"
          >
            {yTicks.map((val, idx) => {
              const y = padTop + plotH - (val / maxVal) * plotH;
              return (
                <g key={idx}>
                  <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                  <text x={padLeft - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B">
                    {val >= 1000 ? `${Math.round(val / 100) / 10}k` : val}
                  </text>
                </g>
              );
            })}

            {data.map((d, idx) => {
              const cx = padLeft + idx * stepX + stepX / 2;
              const invH = Math.max(2, (d.invoiced / maxVal) * plotH);
              const colH = Math.max(2, (d.collected / maxVal) * plotH);
              const qH = Math.max(2, (d.quoted / maxVal) * plotH);

              const showLabel = data.length <= 12 || idx % Math.ceil(data.length / 8) === 0;
              const isHovered = hoveredIdx === idx;

              return (
                <g
                  key={d.key}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{ cursor: 'pointer' }}
                >
                  {isHovered && (
                    <rect
                      x={padLeft + idx * stepX + 2}
                      y={padTop}
                      width={Math.max(4, stepX - 4)}
                      height={plotH}
                      rx={4}
                      fill="#F1F5F9"
                    />
                  )}
                  <rect
                    x={showQuoted ? cx - barW * 1.55 : cx - barW * 1.05}
                    y={padTop + plotH - invH}
                    width={barW}
                    height={invH}
                    rx={3}
                    fill="#4F46E5"
                  />
                  <rect
                    x={showQuoted ? cx - barW * 0.45 : cx + barW * 0.05}
                    y={padTop + plotH - colH}
                    width={barW}
                    height={colH}
                    rx={3}
                    fill="#10B981"
                  />
                  {showQuoted && (
                    <rect
                      x={cx + barW * 0.65}
                      y={padTop + plotH - qH}
                      width={barW}
                      height={qH}
                      rx={3}
                      fill="#06B6D4"
                      opacity={0.85}
                    />
                  )}
                  {showLabel && (
                    <text x={cx} y={height - 10} textAnchor="middle" fontSize="10" fill="#64748B">
                      {d.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </Card>
  );
}
