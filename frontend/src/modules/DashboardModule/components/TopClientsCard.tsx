import { Avatar, Button, Card, Empty, Progress, Spin, Typography } from 'antd';
import { TrophyOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useMoney } from '@/settings';
import { selectMoneyFormat } from '@/redux/settings/selectors';
import { useSelector } from 'react-redux';

const { Text } = Typography;

export interface TopClientItem {
  _id: string;
  name: string;
  email?: string;
  totalBilled: number;
  totalPaid: number;
  invoiceCount: number;
}

interface TopClientsCardProps {
  items: TopClientItem[];
  isLoading?: boolean;
}

export default function TopClientsCard({ items = [], isLoading = false }: TopClientsCardProps) {
  const navigate = useNavigate();
  const { moneyFormatter } = useMoney();
  const money_format_settings: any = useSelector(selectMoneyFormat);
  const currency_code = money_format_settings?.default_currency_code;

  const topBilled = Math.max(1, ...items.map((c) => c.totalBilled || 0));

  return (
    <Card
      className="shadow"
      style={{ borderRadius: 14, height: '100%' }}
      styles={{ body: { padding: '14px 20px' } }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
            <TrophyOutlined style={{ color: '#4F46E5', marginRight: 8 }} />
            Top Revenue Clients
          </span>
          <Button type="link" size="small" onClick={() => navigate('/customer')} style={{ padding: 0 }}>
            All Clients <ArrowRightOutlined />
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <div style={{ padding: 40, textAlign: 'center' }}><Spin /></div>
      ) : items.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No client billing data yet" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {items.map((client, index) => {
            const sharePct = Math.round(((client.totalBilled || 0) / topBilled) * 100);
            return (
              <div
                key={client._id}
                style={{
                  padding: '9px 0',
                  borderBottom: index < items.length - 1 ? '1px solid #F1F5F9' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar
                      size="small"
                      style={{
                        background: index === 0 ? '#4F46E5' : '#E2E8F0',
                        color: index === 0 ? '#FFFFFF' : '#334155',
                        fontWeight: 700,
                      }}
                    >
                      {client.name?.charAt(0)?.toUpperCase() || 'C'}
                    </Avatar>
                    <div>
                      <Text strong style={{ fontSize: 13, display: 'block', lineHeight: 1.2 }}>
                        {client.name}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        {client.invoiceCount} invoice{client.invoiceCount === 1 ? '' : 's'}
                      </Text>
                    </div>
                  </div>
                  <Text strong style={{ fontSize: 13 }}>
                    {moneyFormatter({ amount: client.totalBilled, currency_code })}
                  </Text>
                </div>
                <Progress percent={sharePct} showInfo={false} size="small" strokeColor="#4F46E5" style={{ marginTop: 4 }} />
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
