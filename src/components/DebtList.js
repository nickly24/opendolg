import React, { useState } from 'react';
import { Card, List, Button, Popconfirm, Tag, Typography, Space, Empty, Drawer, Checkbox, Statistic, Row, Col } from 'antd';
import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { DEBT_TYPES, DEBT_TYPE_LABELS } from '../constants/debtTypes';
import { useApp } from '../context/AppContext';
import { getScheduleForDebt } from '../utils/schedules';

const { Text } = Typography;

function getTakenSum(debt) {
  switch (debt.type) {
    case DEBT_TYPES.CREDIT:
      return debt.loanSum;
    case DEBT_TYPES.CREDIT_CARD:
      return debt.totalDebt;
    case DEBT_TYPES.MICROLOAN_SHORT:
    case DEBT_TYPES.MICROLOAN_LONG:
      return debt.initialSum;
    case DEBT_TYPES.DEBT_TO_PEOPLE:
      return debt.amount;
    default:
      return null;
  }
}

export default function DebtList({ onEditDebt }) {
  const { debts, removeDebt, togglePayment } = useApp();
  const [selectedDebtId, setSelectedDebtId] = useState(null);
  const selectedDebt = debts.find((d) => d.id === selectedDebtId) || null;

  if (!debts.length) {
    return (
      <Card title="Мои долги">
        <Empty description="Нет добавленных долгов. Добавьте первый долг." />
      </Card>
    );
  }

  const schedule = selectedDebt ? getScheduleForDebt(selectedDebt) : [];
  const totalSum = schedule.reduce((s, p) => s + p.amount, 0);
  const paidCount = schedule.filter((p) => p.paid).length;
  const paidSum = schedule.filter((p) => p.paid).reduce((s, p) => s + p.amount, 0);

  const isClosed = (debt) => {
    const sch = getScheduleForDebt(debt);
    return sch.length > 0 && sch.every((p) => p.paid);
  };

  const sortedDebts = [...debts].sort((a, b) => {
    const aClosed = isClosed(a);
    const bClosed = isClosed(b);
    if (aClosed === bClosed) return 0;
    return aClosed ? 1 : -1;
  });

  return (
    <>
      <Card title="Мои долги">
        <List
          itemLayout="horizontal"
          dataSource={sortedDebts}
          renderItem={(debt) => {
            const sch = getScheduleForDebt(debt);
            const paid = sch.filter((p) => p.paid).length;
            const taken = getTakenSum(debt);
            const closed = isClosed(debt);
            return (
              <List.Item
                style={{
                  cursor: 'pointer',
                  ...(closed ? { backgroundColor: 'rgba(82, 196, 26, 0.12)' } : {}),
                }}
                onClick={() => setSelectedDebtId(debt.id)}
                actions={[
                  <Popconfirm
                    key="del"
                    title="Удалить этот долг?"
                    onConfirm={(e) => {
                      e?.stopPropagation?.();
                      removeDebt(debt.id);
                      if (selectedDebtId === debt.id) setSelectedDebtId(null);
                    }}
                    okText="Да"
                    cancelText="Нет"
                    onCancel={(e) => e?.stopPropagation?.()}
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </Popconfirm>,
                ]}
              >
                <List.Item.Meta
                  title={
                    <Space style={{ fontSize: 16, fontWeight: 600 }}>
                      <span>{debt.name}</span>
                      <Tag>{DEBT_TYPE_LABELS[debt.type]}</Tag>
                    </Space>
                  }
                  description={
                    <Space wrap style={{ fontSize: 15, fontWeight: 600 }}>
                      {taken != null && (
                        <Text strong style={{ fontSize: 15 }}>
                          Взято: {Number(taken).toLocaleString('ru-RU')} ₽
                        </Text>
                      )}
                      <Text strong style={{ fontSize: 15 }}>
                        Закрыто на {sch.length ? Math.round((paid / sch.length) * 100) : 0}%
                      </Text>
                    </Space>
                  }
                />
              </List.Item>
            );
          }}
        />
      </Card>

      <Drawer
        title={
          <Space>
            <span>{selectedDebt?.name}</span>
            {selectedDebt && <Tag>{DEBT_TYPE_LABELS[selectedDebt.type]}</Tag>}
          </Space>
        }
        placement="right"
        width={400}
        open={!!selectedDebt}
        onClose={() => setSelectedDebtId(null)}
        destroyOnClose
      >
        {selectedDebt && (
          <>
            {onEditDebt && (
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={() => onEditDebt(selectedDebt)}
                style={{ marginBottom: 16 }}
              >
                Редактировать долг
              </Button>
            )}
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
              <Col span={12}>
                <Statistic
                  title="Всего к выплате"
                  value={totalSum}
                  precision={0}
                  suffix="₽"
                  formatter={(v) => Number(v).toLocaleString('ru-RU')}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="Уже внесено"
                  value={paidSum}
                  precision={0}
                  suffix="₽"
                  formatter={(v) => Number(v).toLocaleString('ru-RU')}
                />
              </Col>
              <Col span={12}>
                <Statistic title="Платежей закрыто" value={paidCount} suffix={`/ ${schedule.length}`} />
              </Col>
              <Col span={12}>
                <Statistic
                  title="Осталось"
                  value={totalSum - paidSum}
                  precision={0}
                  suffix="₽"
                  formatter={(v) => Number(v).toLocaleString('ru-RU')}
                />
              </Col>
            </Row>

            <Text strong>Платежи</Text>
            <List
              size="small"
              dataSource={schedule}
              style={{ marginTop: 8 }}
              renderItem={(p) => (
                <List.Item
                  extra={
                    <Checkbox
                      checked={!!p.paid}
                      onChange={() => togglePayment(selectedDebt.id, p.date)}
                    >
                      Внесён
                    </Checkbox>
                  }
                >
                  <List.Item.Meta
                    title={`№${p.index} — ${dayjs(p.date).format('D MMM YYYY')}`}
                    description={`${p.amount.toLocaleString('ru-RU')} ₽`}
                  />
                </List.Item>
              )}
            />
          </>
        )}
      </Drawer>
    </>
  );
}
