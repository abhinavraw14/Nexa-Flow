import { Card, Divider, Spin, Tag, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

const { Text } = Typography;

export interface FunnelStage {
  stage: string;
  count: number;
  percentage: number;
  route: string;
  color: string;
}

interface PipelineFunnelCardProps {
  funnel: FunnelStage[];
  activeClients?: number;
  totalClients?: number;
  leadConversionRate?: number;
  isLoading?: boolean;
}

export default function PipelineFunnelCard({
  funnel = [],
  activeClients = 0,
  totalClients = 0,
  leadConversionRate = 0,
  isLoading = false,
}: PipelineFunnelCardProps) {
  const navigate = useNavigate();

  return (
    <Card
      className="shadow"
      style={{ borderRadius: 14, height: '100%' }}
      styles={{ body: { padding: '20px 22px' } }}
      title={
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>Lead-to-Cash Funnel</div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Click any stage to jump straight to that pipeline view
          </Text>
        </div>
      }
    >
      {isLoading ? (
        <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Spin />
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {funnel.map((item) => (
              <div
                key={item.stage}
                onClick={() => navigate(item.route)}
                style={{ cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 13 }}>
                  <Text strong style={{ color: '#334155' }}>{item.stage}</Text>
                  <Text strong style={{ color: '#0F172A' }}>{item.count}</Text>
                </div>
                <div style={{ height: 8, background: '#F1F5F9', borderRadius: 99, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.max(item.count > 0 ? 8 : 0, Math.min(100, item.percentage))}%`,
                      height: '100%',
                      background: item.color,
                      borderRadius: 99,
                      transition: 'width 0.35s ease',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <Divider style={{ margin: '16px 0 12px' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div>
              <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>Active Customers</Text>
              <Text strong style={{ fontSize: 16 }}>
                {activeClients} <Text type="secondary" style={{ fontSize: 12 }}>/ {totalClients}</Text>
              </Text>
            </div>
            <Tag color="purple" style={{ margin: 0, borderRadius: 6, fontWeight: 600 }}>
              {leadConversionRate}% Pipeline Conv.
            </Tag>
          </div>
        </>
      )}
    </Card>
  );
}
