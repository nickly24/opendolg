import React, { useState, useMemo } from 'react';
import { Card, Calendar, List, Tag, Typography, Checkbox, Space, Empty, Row, Col, Modal } from 'antd';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import { useApp } from '../context/AppContext';
import { getAllPayments, isDebtClosed } from '../utils/schedules';
import { DEBT_TYPE_LABELS } from '../constants/debtTypes';

dayjs.locale('ru');
const { Text } = Typography;

export default function PaymentCalendar() {
  const { debts, togglePayment } = useApp();
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [dayDetailVisible, setDayDetailVisible] = useState(false);

  const openDebts = useMemo(() => debts.filter((d) => !isDebtClosed(d)), [debts]);
  const allPayments = useMemo(() => getAllPayments(openDebts), [openDebts]);
  const paymentsByDate = useMemo(() => {
    const map = {};
    allPayments.forEach((p) => {
      if (!map[p.date]) map[p.date] = [];
      map[p.date].push(p);
    });
    return map;
  }, [allPayments]);

  const todayStr = dayjs().format('YYYY-MM-DD');
  const dayPayments = paymentsByDate[selectedDate.format('YYYY-MM-DD')] || [];
  const totalDay = dayPayments.reduce((s, p) => s + p.amount, 0);

  const isOverdue = (dateStr) => dateStr < todayStr;

  const monthStart = selectedDate.startOf('month').format('YYYY-MM-DD');
  const monthEnd = selectedDate.endOf('month').format('YYYY-MM-DD');
  const paymentsInMonth = useMemo(
    () => allPayments.filter((p) => p.date >= monthStart && p.date <= monthEnd),
    [allPayments, monthStart, monthEnd]
  );
  const totalInMonth = paymentsInMonth.reduce((s, p) => s + p.amount, 0);
  const paidInMonth = paymentsInMonth.filter((p) => p.paid).reduce((s, p) => s + p.amount, 0);
  const leftInMonth = totalInMonth - paidInMonth;
  const overdueTotal = useMemo(
    () => allPayments.filter((p) => !p.paid && p.date < todayStr).reduce((s, p) => s + p.amount, 0),
    [allPayments, todayStr]
  );

  const dateCellRender = (date) => {
    const key = date.format('YYYY-MM-DD');
    const list = paymentsByDate[key] || [];
    if (!list.length) return null;
    const displayList = list.slice(0, 2);
    const rest = list.length - displayList.length;
    return (
      <div className="calendar-cell-content">
        {displayList.map((p) => {
          const overdue = !p.paid && isOverdue(p.date);
          return (
            <div key={`${p.debtId}-${p.date}-${p.index}`} className="calendar-cell-line">
              {p.paid ? (
                <span className="calendar-cell-paid">✓</span>
              ) : overdue ? (
                <span className="calendar-cell-overdue">!</span>
              ) : (
                <span className="calendar-cell-pending">○</span>
              )}
              <span className="calendar-cell-amount">{p.amount.toLocaleString('ru-RU')} ₽</span>
            </div>
          );
        })}
        {rest > 0 && <div className="calendar-cell-more">+{rest}</div>}
      </div>
    );
  };

  return (
    <Card title="График платежей">
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <div className="payment-calendar-wrapper">
          <Calendar
            fullscreen={false}
            onSelect={(d) => {
              setSelectedDate(d);
              setDayDetailVisible(true);
            }}
            value={selectedDate}
            dateCellRender={dateCellRender}
            locale={{ lang: { locale: 'ru', today: 'Сегодня' } }}
          />
        </div>
        <Card size="small" title={`Итоги за ${selectedDate.format('MMMM YYYY')}`} bordered style={{ border: '1px solid #d9d9d9' }}>
          <Row gutter={[16, 8]}>
            <Col xs={24} sm={12}>
              <Text type="secondary">Общая просрочка</Text>
              <div style={{ fontSize: 16, fontWeight: 600, color: overdueTotal > 0 ? '#ff4d4f' : undefined }}>
                {overdueTotal.toLocaleString('ru-RU')} ₽
              </div>
            </Col>
            <Col xs={24} sm={12}>
              <Text type="secondary">Сумма выплат в этом месяце</Text>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{totalInMonth.toLocaleString('ru-RU')} ₽</div>
            </Col>
            <Col xs={24} sm={12}>
              <Text type="secondary">Выплачено в этом месяце</Text>
              <div style={{ fontSize: 16, fontWeight: 600, color: '#52c41a' }}>
                {paidInMonth.toLocaleString('ru-RU')} ₽
              </div>
            </Col>
            <Col xs={24} sm={12}>
              <Text type="secondary">Осталось в этом месяце</Text>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{leftInMonth.toLocaleString('ru-RU')} ₽</div>
            </Col>
          </Row>
        </Card>
        <Modal
          title={`Платежи на ${selectedDate.format('D MMMM YYYY')}`}
          open={dayDetailVisible}
          onCancel={() => {
            setDayDetailVisible(false);
            setSelectedDate((d) => d.clone().startOf('month'));
          }}
          footer={null}
          width={480}
        >
          {dayPayments.length === 0 ? (
            <Empty description="В этот день платежей нет" />
          ) : (
            <>
              <div style={{ marginBottom: 12, padding: '8px 12px', background: '#fafafa', borderRadius: 4, border: '1px solid #f0f0f0' }}>
                <Text strong>Итого: {totalDay.toLocaleString('ru-RU')} ₽</Text>
              </div>
              <List
                size="small"
                bordered
                dataSource={dayPayments}
                style={{ border: '1px solid #e8e8e8', borderRadius: 4 }}
                renderItem={(p) => {
                  const overdue = !p.paid && isOverdue(p.date);
                  return (
                    <List.Item
                      extra={
                        <Space>
                          {overdue && (
                            <Tag color="error">Просрочка</Tag>
                          )}
                          <Checkbox
                            checked={!!p.paid}
                            onChange={() => togglePayment(p.debtId, p.date)}
                          >
                            Внесён
                          </Checkbox>
                        </Space>
                      }
                    >
                      <List.Item.Meta
                        title={
                          <Space>
                            <span>{p.debtName}</span>
                            <Tag>{DEBT_TYPE_LABELS[p.debtType]}</Tag>
                          </Space>
                        }
                        description={`Платёж №${p.index} — ${p.amount.toLocaleString('ru-RU')} ₽`}
                      />
                    </List.Item>
                  );
                }}
              />
            </>
          )}
        </Modal>
      </Space>
    </Card>
  );
}
