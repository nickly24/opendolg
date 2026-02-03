import React, { useMemo, useState } from 'react';
import { Card, Row, Col, Statistic, Progress, Typography, Segmented } from 'antd';
import dayjs from 'dayjs';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { getAllPayments } from '../utils/schedules';

const { Text } = Typography;

const GRANULARITY = { year: 'year', month: 'month', day: 'day' };

function buildDailyDebtSeries(allPayments) {
  if (!allPayments.length) return [];
  const debtStartDates = allPayments.map((p) => p.debtStartDate).filter(Boolean);
  const paymentDates = allPayments.map((p) => p.date);
  const minDate = debtStartDates.length
    ? [].concat(debtStartDates, paymentDates).reduce((a, b) => (a < b ? a : b))
    : paymentDates.reduce((a, b) => (a < b ? a : b));
  const maxDate = paymentDates.reduce((a, b) => (a > b ? a : b));
  const series = [];
  let d = dayjs(minDate);
  const end = dayjs(maxDate);
  while (d.isBefore(end) || d.isSame(end, 'day')) {
    const dateStr = d.format('YYYY-MM-DD');
    let debt = 0;
    allPayments.forEach((p) => {
      if (!p.debtStartDate || p.debtStartDate > dateStr) return;
      if (p.date > dateStr) debt += p.amount;
      else if (!p.paid) debt += p.amount;
    });
    series.push({ date: dateStr, debt });
    d = d.add(1, 'day');
  }
  return series;
}

function aggregateSeries(dailySeries, granularity) {
  if (!dailySeries.length) return [];
  if (granularity === GRANULARITY.day) return dailySeries;
  if (granularity === GRANULARITY.year) {
    const years = [...new Set(dailySeries.map((x) => dayjs(x.date).year()))].sort();
    return years.map((y) => {
      const lastInYear = dailySeries.filter((x) => dayjs(x.date).year() === y).pop();
      return lastInYear ? { date: lastInYear.date, debt: lastInYear.debt } : { date: `${y}-12-31`, debt: 0 };
    });
  }
  if (granularity === GRANULARITY.month) {
    const months = [...new Set(dailySeries.map((x) => dayjs(x.date).format('YYYY-MM')))].sort();
    return months.map((m) => {
      const lastInMonth = dailySeries.filter((x) => dayjs(x.date).format('YYYY-MM') === m).pop();
      return lastInMonth ? { date: lastInMonth.date, debt: lastInMonth.debt } : { date: `${m}-01`, debt: 0 };
    });
  }
  return dailySeries;
}

function formatChartDate(dateStr, granularity) {
  const d = dayjs(dateStr);
  if (granularity === GRANULARITY.year) return d.format('YYYY');
  if (granularity === GRANULARITY.month) return d.format('MMM YYYY');
  return d.format('D MMM YY');
}

export default function Analytics() {
  const { debts } = useApp();
  const [granularity, setGranularity] = useState(GRANULARITY.month);

  const stats = useMemo(() => {
    const allPayments = getAllPayments(debts);
    const totalPayments = allPayments.length;
    const paidCount = allPayments.filter((p) => p.paid).length;
    const totalAmount = allPayments.reduce((s, p) => s + p.amount, 0);
    const paidAmount = allPayments.filter((p) => p.paid).reduce((s, p) => s + p.amount, 0);
    const remainingAmount = totalAmount - paidAmount;
    const percentClosed = totalPayments ? Math.round((paidCount / totalPayments) * 100) : 0;
    const percentPaid = totalAmount ? Math.round((paidAmount / totalAmount) * 100) : 0;

    return {
      totalPayments,
      paidCount,
      totalAmount,
      paidAmount,
      remainingAmount,
      percentClosed,
      percentPaid,
    };
  }, [debts]);

  const chartData = useMemo(() => {
    const allPayments = getAllPayments(debts);
    const daily = buildDailyDebtSeries(allPayments);
    return aggregateSeries(daily, granularity);
  }, [debts, granularity]);

  if (!debts.length) {
    return (
      <Card title="Аналитика">
        <Text type="secondary">Добавьте долги, чтобы видеть статистику.</Text>
      </Card>
    );
  }

  return (
    <Card title="Аналитика">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={8}>
          <Card size="small">
            <Statistic
              title="Платежей закрыто"
              value={stats.paidCount}
              suffix={`/ ${stats.totalPayments}`}
            />
            <Progress percent={stats.percentClosed} showInfo size="small" style={{ marginTop: 8 }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card size="small">
            <Statistic
              title="Суммарно выплачено"
              value={stats.paidAmount}
              precision={0}
              suffix="₽"
              formatter={(v) => Number(v).toLocaleString('ru-RU')}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card size="small">
            <Statistic
              title="Осталось выплатить"
              value={stats.remainingAmount}
              precision={0}
              suffix="₽"
              formatter={(v) => Number(v).toLocaleString('ru-RU')}
            />
            <Progress percent={100 - stats.percentPaid} status="active" size="small" style={{ marginTop: 8 }} />
          </Card>
        </Col>
        <Col span={24}>
          <Card size="small" title="Общий прогресс по сумме">
            <Progress percent={stats.percentPaid} strokeColor="#52c41a" />
            <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
              Выплачено {stats.paidAmount.toLocaleString('ru-RU')} ₽ из {stats.totalAmount.toLocaleString('ru-RU')} ₽
            </Text>
          </Card>
        </Col>
        <Col span={24}>
          <Card
            size="small"
            title="Динамика задолженности"
            extra={
              <Segmented
                value={granularity}
                onChange={setGranularity}
                options={[
                  { label: 'По годам', value: GRANULARITY.year },
                  { label: 'По месяцам', value: GRANULARITY.month },
                  { label: 'По дням', value: GRANULARITY.day },
                ]}
              />
            }
          >
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => formatChartDate(v, granularity)}
                    fontSize={11}
                  />
                  <YAxis
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                    fontSize={11}
                  />
                  <Tooltip
                    formatter={(value) => [`${Number(value).toLocaleString('ru-RU')} ₽`, 'Задолженность']}
                    labelFormatter={(label) => formatChartDate(label, granularity)}
                  />
                  <Line
                    type="monotone"
                    dataKey="debt"
                    stroke="#1890ff"
                    strokeWidth={2}
                    dot={chartData.length <= 24}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <Text type="secondary">Нет данных для графика</Text>
            )}
          </Card>
        </Col>
      </Row>
    </Card>
  );
}
