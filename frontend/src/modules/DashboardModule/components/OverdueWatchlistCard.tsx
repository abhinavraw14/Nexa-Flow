import { Button, Card, Empty, Spin, Tag, Typography } from 'antd';
import { WarningOutlined, DollarOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useMoney } from '@/settings';

const { Text } = Typography;

export interface OverdueInvoiceItem {
  _id: string;
  number: number;
  year: number;
  clientName: string;
  balanceDue: number;
  currency: string;
  daysOverdue: number;
}

interface OverdueWatchlistCardProps {
  items: OverdueInvoiceItem[];
  isLoading?: boolean;
}

export default function OverdueWatchlistCard({ items = [], isLoading = false }: OverdueWatchlistCardProps) {
  const navigate = useNavigate();
  const { moneyFormatter } = useMoney();

  return (
    <Card
      className="shadow"
      style={{ borderRadius: 14, height: '100%' }}
      styles={{ body: { padding: '14px 20px' } }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
            <WarningOutlined style={{ color: '#EF4444', marginRight: 8 }} />
            Overdue Receivables
          </span>
          <Tag color={items.length > 0 ? 'red' : 'green'} style={{ margin: 0 }}>
            {items.length > 0 ? `${items.length} Action Needed` : 'All Clear'}
          </Tag>
        </div>
      }
    >
      {isLoading ? (
        <div style={{ padding: 40, textAlign: 'center' }}><Spin /></div>
      ) : items.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No overdue invoices right now" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {items.map((item, idx) => (
            <div
              key={item._id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '10px 0',
                borderBottom: idx < items.length - 1 ? '1px solid #F1F5F9' : 'none',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div
                  onClick={() => navigate(`/invoice/read/${item._id}`)}
                  style={{
                    cursor: 'pointer',
                    fontWeight: 600,
                    color: '#1E293B',
                    fontSize: 13,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  #{item.number}/{item.year} • {item.clientName}
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 3 }}>
                  <Text strong style={{ color: '#DC2626', fontSize: 12 }}>
                    {moneyFormatter({ amount: item.balanceDue, currency_code: item.currency })}
                  </Text>
                  <Tag color="error" style={{ margin: 0, fontSize: 11 }}>
                    {item.daysOverdue}d overdue
                  </Tag>
                </div>
              </div>
              <Button
                type="primary"
                size="small"
                icon={<DollarOutlined />}
                onClick={() => navigate(`/invoice/pay/${item._id}`)}
                style={{ borderRadius: 6, flexShrink: 0 }}
              >
                Collect
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
