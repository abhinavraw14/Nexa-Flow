import { Col, Spin, Tag, Typography } from 'antd';
import { useMoney } from '@/settings';
import { selectMoneyFormat } from '@/redux/settings/selectors';
import { useSelector } from 'react-redux';
import type { ReactNode } from 'react';

const { Text } = Typography;

interface AnalyticSummaryCardProps {
  title: string;
  data?: number;
  subLabel?: string;
  tagText?: string;
  tagColor?: string;
  accentColor?: string;
  icon?: ReactNode;
  isLoading?: boolean;
  onClick?: () => void;
}

export default function AnalyticSummaryCard({
  title,
  data = 0,
  subLabel,
  tagText,
  tagColor = 'blue',
  accentColor = '#4F46E5',
  icon,
  isLoading = false,
  onClick,
}: AnalyticSummaryCardProps) {
  const { moneyFormatter } = useMoney();
  const money_format_settings: any = useSelector(selectMoneyFormat);

  return (
    <Col xs={{ span: 24 }} sm={{ span: 12 }} md={{ span: 12 }} lg={{ span: 6 }}>
      <div
        className="whiteBox shadow"
        onClick={onClick}
        style={{
          borderRadius: 14,
          padding: '18px 20px',
          borderTop: `3px solid ${accentColor}`,
          cursor: onClick ? 'pointer' : 'default',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text strong style={{ color: '#475569', fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            {title}
          </Text>
          {icon && (
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: `${accentColor}15`,
                color: accentColor,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
              }}
            >
              {icon}
            </span>
          )}
        </div>

        <div>
          {isLoading ? (
            <Spin size="small" />
          ) : (
            <div
              style={{
                fontSize: 26,
                fontWeight: 700,
                color: '#0F172A',
                lineHeight: 1.2,
                letterSpacing: '-0.02em',
                direction: 'ltr',
              }}
            >
              {moneyFormatter({
                amount: data || 0,
                currency_code: money_format_settings?.default_currency_code,
              })}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          {subLabel && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {subLabel}
            </Text>
          )}
          {tagText && (
            <Tag color={tagColor} style={{ margin: 0, borderRadius: 6, fontWeight: 600, fontSize: 11 }}>
              {tagText}
            </Tag>
          )}
        </div>
      </div>
    </Col>
  );
}
