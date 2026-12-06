import { Button, Card, Empty, Progress, Spin, Tag, Typography } from 'antd';
import { AlertOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useMoney } from '@/settings';
import { selectMoneyFormat } from '@/redux/settings/selectors';
import { useSelector } from 'react-redux';

const { Text } = Typography;

export interface LowStockItem {
  _id: string;
  name: string;
  sku?: string;
  stockQuantity: number;
  reservedQuantity: number;
  minStock: number;
  unit?: string;
}

interface InventoryRadarCardProps {
  items: LowStockItem[];
  inventoryValue?: number;
  availableUnits?: number;
  totalProducts?: number;
  isLoading?: boolean;
}

export default function InventoryRadarCard({
  items = [],
  inventoryValue = 0,
  availableUnits = 0,
  totalProducts = 0,
  isLoading = false,
}: InventoryRadarCardProps) {
  const navigate = useNavigate();
  const { moneyFormatter } = useMoney();
  const money_format_settings: any = useSelector(selectMoneyFormat);

  return (
    <Card
      className="shadow"
      style={{ borderRadius: 14, height: '100%' }}
      styles={{ body: { padding: '14px 20px' } }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
            <AlertOutlined style={{ color: '#F59E0B', marginRight: 8 }} />
            Inventory Risk Radar
          </span>
          <Button type="link" size="small" onClick={() => navigate('/inventorystock')} style={{ padding: 0 }}>
            Stock <ArrowRightOutlined />
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <div style={{ padding: 40, textAlign: 'center' }}><Spin /></div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
              padding: '10px 12px',
              background: '#F8FAFC',
              borderRadius: 10,
              marginBottom: 12,
            }}
          >
            <div>
              <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>SKUs</Text>
              <Text strong style={{ fontSize: 14 }}>{totalProducts}</Text>
            </div>
            <div>
              <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>Avail. Units</Text>
              <Text strong style={{ fontSize: 14 }}>{availableUnits}</Text>
            </div>
            <div>
              <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>Stock Value</Text>
              <Text strong style={{ fontSize: 14 }}>
                {moneyFormatter({
                  amount: inventoryValue,
                  currency_code: money_format_settings?.default_currency_code,
                })}
              </Text>
            </div>
          </div>

          {items.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="All tracked SKUs above min stock" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {items.map((item, idx) => {
                const denom = Math.max(1, item.minStock || 1);
                const pct = Math.min(100, Math.round((item.stockQuantity / denom) * 100));
                const isOut = item.stockQuantity <= 0;
                return (
                  <div
                    key={item._id}
                    style={{
                      padding: '8px 0',
                      borderBottom: idx < items.length - 1 ? '1px solid #F1F5F9' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, gap: 6 }}>
                      <Text strong style={{ fontSize: 13 }}>
                        {item.name} {item.sku ? <Text type="secondary" style={{ fontSize: 11 }}>({item.sku})</Text> : null}
                      </Text>
                      <Tag color={isOut ? 'red' : 'orange'} style={{ margin: 0, fontSize: 11, flexShrink: 0 }}>
                        {item.stockQuantity} / {item.minStock} {item.unit || 'pcs'}
                      </Tag>
                    </div>
                    <Progress
                      percent={pct}
                      showInfo={false}
                      size="small"
                      strokeColor={isOut ? '#EF4444' : '#F59E0B'}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
