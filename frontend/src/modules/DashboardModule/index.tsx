import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Col, Row, Segmented, Space, Tag, Typography } from 'antd';
import {
  DollarCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FundProjectionScreenOutlined,
  DownloadOutlined,
  ReloadOutlined,
  PlusOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

import useLanguage from '@/locale/useLanguage';
import { useMoney } from '@/settings';
import { request } from '@/request';
import { selectMoneyFormat } from '@/redux/settings/selectors';

import SummaryCard from './components/SummaryCard';
import RevenueTrendChart from './components/RevenueTrendChart';
import PipelineFunnelCard from './components/PipelineFunnelCard';
import OverdueWatchlistCard from './components/OverdueWatchlistCard';
import InventoryRadarCard from './components/InventoryRadarCard';
import TopClientsCard from './components/TopClientsCard';
import RecentTable from './components/RecentTable';

const { Title, Text } = Typography;

const STATUS_COLORS: Record<string, string> = {
  paid: 'green',
  partially: 'cyan',
  unpaid: 'orange',
  overdue: 'red',
  accepted: 'green',
  sent: 'blue',
  pending: 'gold',
  draft: 'default',
  declined: 'red',
  expired: 'volcano',
  cancelled: 'default',
  refunded: 'purple',
};

type RangeOption = '7d' | '30d' | '90d' | '12m' | 'all';

export default function DashboardModule() {
  const translate = useLanguage();
  const navigate = useNavigate();
  const { moneyFormatter } = useMoney();
  const money_format_settings: any = useSelector(selectMoneyFormat);

  const [range, setRange] = useState<RangeOption>('12m');
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const loadAnalytics = useCallback(async (selectedRange: RangeOption) => {
    setLoading(true);
    const res = await request.get({ entity: `dashboard/analytics?range=${selectedRange}` });
    if (res?.success && res?.result) {
      setAnalytics(res.result);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAnalytics(range);
  }, [range, loadAnalytics]);

  const kpis = analytics?.kpis || {};

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Range', range],
      ['Invoiced Revenue', kpis.invoicedTotal || 0],
      ['Invoice Count', kpis.invoicedCount || 0],
      ['Collected Cash', kpis.collectedTotal || 0],
      ['Collection Rate (%)', kpis.collectionRate || 0],
      ['Outstanding Receivables', kpis.outstandingTotal || 0],
      ['Overdue Amount', kpis.overdueTotal || 0],
      ['Overdue Count', kpis.overdueCount || 0],
      ['Quote Pipeline', kpis.quoteTotal || 0],
      ['Quote Win Rate (%)', kpis.quoteWinRate || 0],
      ['Active Clients', kpis.activeClients || 0],
      ['Total Leads', kpis.totalLeads || 0],
      ['Inventory Value', kpis.inventoryValue || 0],
      ['Low Stock SKUs', kpis.lowStockCount || 0],
    ];
    const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexaflow-dashboard-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const invoiceColumns = [
    {
      title: translate('number'),
      dataIndex: 'number',
      render: (num: number, record: any) => `#${num}/${record.year}`,
    },
    {
      title: translate('Client'),
      dataIndex: ['client', 'name'],
    },
    {
      title: translate('Total'),
      dataIndex: 'total',
      onCell: () => ({
        style: { textAlign: 'right', whiteSpace: 'nowrap', direction: 'ltr' as const },
      }),
      render: (total: any, record: any) => moneyFormatter({ amount: total, currency_code: record.currency }),
    },
    {
      title: translate('Status'),
      dataIndex: 'paymentStatus',
      render: (paymentStatus: string, record: any) => {
        const label = paymentStatus || record.status || 'draft';
        return (
          <Tag color={STATUS_COLORS[label] || 'default'} style={{ textTransform: 'capitalize', margin: 0 }}>
            {label}
          </Tag>
        );
      },
    },
  ];

  const quoteColumns = [
    {
      title: translate('number'),
      dataIndex: 'number',
      render: (num: number, record: any) => `#${num}/${record.year}`,
    },
    {
      title: translate('Client'),
      dataIndex: ['client', 'name'],
    },
    {
      title: translate('Total'),
      dataIndex: 'total',
      onCell: () => ({
        style: { textAlign: 'right', whiteSpace: 'nowrap', direction: 'ltr' as const },
      }),
      render: (total: any, record: any) => moneyFormatter({ amount: total, currency_code: record.currency }),
    },
    {
      title: translate('Status'),
      dataIndex: 'status',
      render: (status: string) => (
        <Tag color={STATUS_COLORS[status] || 'default'} style={{ textTransform: 'capitalize', margin: 0 }}>
          {status || 'draft'}
        </Tag>
      ),
    },
  ];

  if (!money_format_settings) {
    return null;
  }

  return (
    <div data-testid="nexaflow-dashboard">
      {/* Executive Command Strip */}
      <Card
        className="shadow"
        style={{
          borderRadius: 16,
          marginBottom: 24,
          background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFF 100%)',
        }}
        styles={{ body: { padding: '18px 22px' } }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div>
            <Space align="center" size={10}>
              <Title level={3} style={{ margin: 0, color: '#0F172A', letterSpacing: '-0.02em' }}>
                Revenue &amp; Operations Command
              </Title>
              <Tag color="indigo" style={{ borderRadius: 99, fontWeight: 600 }}>
                Live
              </Tag>
            </Space>
            <div style={{ marginTop: 4 }}>
              <Text type="secondary" style={{ fontSize: 13 }}>
                Currency: <strong>{money_format_settings?.default_currency_code || 'USD'}</strong>
                {lastUpdated ? ` • Synced at ${lastUpdated}` : ''}
              </Text>
            </div>
          </div>

          <Space wrap size={10}>
            <Segmented
              aria-label="Dashboard Time Range"
              value={range}
              onChange={(val) => setRange(val as RangeOption)}
              options={[
                { label: '7D', value: '7d' },
                { label: '30D', value: '30d' },
                { label: '90D', value: '90d' },
                { label: '12M', value: '12m' },
                { label: 'All', value: 'all' },
              ]}
            />
            <Button icon={<ReloadOutlined />} onClick={() => loadAnalytics(range)} loading={loading}>
              Refresh
            </Button>
            <Button icon={<DownloadOutlined />} onClick={handleExportCsv}>
              Export CSV
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/invoice/create')}
              style={{ background: '#4F46E5', borderColor: '#4F46E5' }}
            >
              New Invoice
            </Button>
          </Space>
        </div>
      </Card>

      {/* Row 1: Executive KPI Cards */}
      <Row gutter={[20, 20]}>
        <SummaryCard
          title="Invoiced Revenue"
          data={kpis.invoicedTotal || 0}
          subLabel={`${kpis.invoicedCount || 0} invoices • Avg ${moneyFormatter({
            amount: kpis.avgInvoiceValue || 0,
            currency_code: money_format_settings?.default_currency_code,
          })}`}
          tagText="Billing"
          tagColor="geekblue"
          accentColor="#4F46E5"
          icon={<DollarCircleOutlined />}
          isLoading={loading}
          onClick={() => navigate('/invoice')}
        />
        <SummaryCard
          title="Cash Collected"
          data={kpis.collectedTotal || 0}
          subLabel={`${kpis.paymentsCount || 0} payments recorded`}
          tagText={`${kpis.collectionRate || 0}% collected`}
          tagColor={(kpis.collectionRate || 0) >= 70 ? 'green' : 'gold'}
          accentColor="#10B981"
          icon={<CheckCircleOutlined />}
          isLoading={loading}
          onClick={() => navigate('/payment')}
        />
        <SummaryCard
          title="Receivables Due"
          data={kpis.outstandingTotal || 0}
          subLabel={
            kpis.overdueCount > 0
              ? `${kpis.overdueCount} overdue (${moneyFormatter({
                  amount: kpis.overdueTotal || 0,
                  currency_code: money_format_settings?.default_currency_code,
                })})`
              : 'No overdue invoices'
          }
          tagText={kpis.overdueCount > 0 ? `${kpis.overdueCount} Overdue` : 'Healthy'}
          tagColor={kpis.overdueCount > 0 ? 'red' : 'green'}
          accentColor={kpis.overdueCount > 0 ? '#EF4444' : '#0EA5E9'}
          icon={<ClockCircleOutlined />}
          isLoading={loading}
          onClick={() => navigate('/invoice')}
        />
        <SummaryCard
          title="Quote Pipeline"
          data={kpis.quoteTotal || 0}
          subLabel={`${kpis.quoteCount || 0} quotes • ${kpis.totalLeads || 0} leads`}
          tagText={`${kpis.quoteWinRate || 0}% win rate`}
          tagColor="cyan"
          accentColor="#06B6D4"
          icon={<FundProjectionScreenOutlined />}
          isLoading={loading}
          onClick={() => navigate('/quote')}
        />
      </Row>

      <div style={{ height: 22 }} />

      {/* Row 2: Revenue vs Collections Chart + Lead-to-Cash Funnel */}
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={16}>
          <RevenueTrendChart data={analytics?.revenueTrend || []} isLoading={loading} />
        </Col>
        <Col xs={24} lg={8}>
          <PipelineFunnelCard
            funnel={analytics?.funnel || []}
            activeClients={kpis.activeClients || 0}
            totalClients={kpis.totalClients || 0}
            leadConversionRate={kpis.leadConversionRate || 0}
            isLoading={loading}
          />
        </Col>
      </Row>

      <div style={{ height: 22 }} />

      {/* Row 3: Actionable Operational Intelligence (USPs) */}
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={8}>
          <OverdueWatchlistCard items={analytics?.overdueInvoices || []} isLoading={loading} />
        </Col>
        <Col xs={24} lg={8}>
          <InventoryRadarCard
            items={analytics?.lowStockProducts || []}
            inventoryValue={kpis.inventoryValue || 0}
            availableUnits={kpis.availableUnits || 0}
            totalProducts={kpis.totalProducts || 0}
            isLoading={loading}
          />
        </Col>
        <Col xs={24} lg={8}>
          <TopClientsCard items={analytics?.topClients || []} isLoading={loading} />
        </Col>
      </Row>

      <div style={{ height: 22 }} />

      {/* Row 4: Recent Invoices & Recent Quotes (with 1-click Quote -> Invoice conversion) */}
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={12}>
          <Card
            className="shadow"
            style={{ borderRadius: 14, height: '100%' }}
            styles={{ body: { padding: '12px 18px' } }}
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                  {translate('Recent Invoices')}
                </span>
                <Button type="link" size="small" onClick={() => navigate('/invoice')} style={{ padding: 0 }}>
                  View all <ArrowRightOutlined />
                </Button>
              </div>
            }
          >
            <RecentTable entity="invoice" dataTableColumns={invoiceColumns} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            className="shadow"
            style={{ borderRadius: 14, height: '100%' }}
            styles={{ body: { padding: '12px 18px' } }}
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                  {translate('Recent Quotes')}
                </span>
                <Button type="link" size="small" onClick={() => navigate('/quote')} style={{ padding: 0 }}>
                  View all <ArrowRightOutlined />
                </Button>
              </div>
            }
          >
            <RecentTable
              entity="quote"
              dataTableColumns={quoteColumns}
              onConverted={() => loadAnalytics(range)}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
