import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, InputNumber, DatePicker, Select, message } from 'antd';
import dayjs from 'dayjs';
import { DEBT_TYPES, DEBT_TYPE_LABELS } from '../constants/debtTypes';
import { useApp } from '../context/AppContext';

const { Option } = Select;

const layout = { labelCol: { span: 8 }, wrapperCol: { span: 16 } };

function getInitialValues(debt) {
  if (!debt) return {};
  const base = { name: debt.name, type: debt.type };
  switch (debt.type) {
    case DEBT_TYPES.CREDIT:
      return {
        ...base,
        loanSum: debt.loanSum,
        monthlyPayment: debt.monthlyPayment,
        numberOfPayments: debt.numberOfPayments,
        loanDate: debt.loanDate ? dayjs(debt.loanDate) : undefined,
        firstPaymentDate: debt.firstPaymentDate ? dayjs(debt.firstPaymentDate) : undefined,
      };
    case DEBT_TYPES.CREDIT_CARD:
      return {
        ...base,
        totalDebt: debt.totalDebt,
        monthlyPayment: debt.monthlyPayment,
        paymentDate: debt.paymentDate ? dayjs(debt.paymentDate) : undefined,
      };
    case DEBT_TYPES.MICROLOAN_SHORT:
      return {
        ...base,
        initialSum: debt.initialSum,
        borrowDate: debt.borrowDate ? dayjs(debt.borrowDate) : undefined,
        repayDate: debt.repayDate ? dayjs(debt.repayDate) : undefined,
        dailyRatePercent: debt.dailyRatePercent,
      };
    case DEBT_TYPES.MICROLOAN_LONG:
      return {
        ...base,
        initialSum: debt.initialSum,
        dailyRatePercent: debt.dailyRatePercent,
        numberOfPayments: debt.numberOfPayments,
        paymentAmount: debt.paymentAmount,
        firstPaymentDate: debt.firstPaymentDate ? dayjs(debt.firstPaymentDate) : undefined,
      };
    case DEBT_TYPES.DEBT_TO_PEOPLE:
      return {
        ...base,
        amount: debt.amount,
        borrowDate: debt.borrowDate ? dayjs(debt.borrowDate) : undefined,
        returnDate: debt.returnDate ? dayjs(debt.returnDate) : undefined,
      };
    default:
      return base;
  }
}

export default function AddDebtForm({ open, onClose, editingDebt }) {
  const [form] = Form.useForm();
  const { addDebt, updateDebt } = useApp();
  const [type, setType] = useState(DEBT_TYPES.CREDIT);

  // При открытии: в режиме редактирования показываем тип и поля из долга, в режиме добавления — сброс
  const displayType = open && editingDebt ? editingDebt.type : type;

  useEffect(() => {
    if (open && !editingDebt) {
      setType(DEBT_TYPES.CREDIT);
      form.resetFields();
    } else if (open && editingDebt) {
      setType(editingDebt.type);
    }
  }, [open, editingDebt, form]);

  const handleOk = () => {
    form.validateFields().then((values) => {
      const debtType = values.type ?? displayType;
      const base = {
        name: values.name,
        type: debtType,
        paidDates: editingDebt ? editingDebt.paidDates : [],
      };
      let payload;
      switch (debtType) {
        case DEBT_TYPES.CREDIT:
          payload = {
            ...base,
            loanSum: values.loanSum,
            monthlyPayment: values.monthlyPayment,
            numberOfPayments: values.numberOfPayments,
            loanDate: values.loanDate.format('YYYY-MM-DD'),
            firstPaymentDate: values.firstPaymentDate.format('YYYY-MM-DD'),
          };
          break;
        case DEBT_TYPES.CREDIT_CARD:
          payload = {
            ...base,
            totalDebt: values.totalDebt,
            monthlyPayment: values.monthlyPayment,
            paymentDate: values.paymentDate.format('YYYY-MM-DD'),
          };
          break;
        case DEBT_TYPES.MICROLOAN_SHORT:
          payload = {
            ...base,
            initialSum: values.initialSum,
            borrowDate: values.borrowDate.format('YYYY-MM-DD'),
            repayDate: values.repayDate.format('YYYY-MM-DD'),
            dailyRatePercent: values.dailyRatePercent,
          };
          break;
        case DEBT_TYPES.MICROLOAN_LONG:
          payload = {
            ...base,
            initialSum: values.initialSum,
            dailyRatePercent: values.dailyRatePercent,
            numberOfPayments: values.numberOfPayments,
            paymentAmount: values.paymentAmount,
            firstPaymentDate: values.firstPaymentDate.format('YYYY-MM-DD'),
          };
          break;
        case DEBT_TYPES.DEBT_TO_PEOPLE:
          payload = {
            ...base,
            amount: values.amount,
            borrowDate: values.borrowDate.format('YYYY-MM-DD'),
            returnDate: values.returnDate.format('YYYY-MM-DD'),
          };
          break;
        default:
          return;
      }
      if (editingDebt) {
        updateDebt(editingDebt.id, payload);
        message.success('Долг сохранён, график пересчитан');
      } else {
        addDebt(payload);
        message.success('Долг добавлен');
      }
      form.resetFields();
      setType(DEBT_TYPES.CREDIT);
      onClose();
    }).catch(() => {});
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  const isEdit = !!editingDebt;

  return (
    <Modal
      title={isEdit ? 'Редактировать долг' : 'Добавить долг'}
      open={open}
      onOk={handleOk}
      onCancel={handleCancel}
      width={520}
      destroyOnClose
      okText={isEdit ? 'Сохранить' : 'Добавить'}
      cancelText="Отмена"
    >
      <Form
        form={form}
        {...layout}
        preserve={false}
        key={open && editingDebt ? editingDebt.id : 'add'}
        initialValues={open && editingDebt ? getInitialValues(editingDebt) : undefined}
      >
        <Form.Item label="Название" name="name" rules={[{ required: true, message: 'Укажите название' }]}>
          <Input placeholder="Например: Кредит в Сбербанке" />
        </Form.Item>
        <Form.Item label="Тип долга" name="type" initialValue={DEBT_TYPES.CREDIT}>
          <Select
            disabled={isEdit}
            onChange={(v) => {
              setType(v);
              form.setFieldValue('type', v);
            }}
          >
            <Option value={DEBT_TYPES.CREDIT}>{DEBT_TYPE_LABELS[DEBT_TYPES.CREDIT]}</Option>
            <Option value={DEBT_TYPES.CREDIT_CARD}>{DEBT_TYPE_LABELS[DEBT_TYPES.CREDIT_CARD]}</Option>
            <Option value={DEBT_TYPES.MICROLOAN_SHORT}>{DEBT_TYPE_LABELS[DEBT_TYPES.MICROLOAN_SHORT]}</Option>
            <Option value={DEBT_TYPES.MICROLOAN_LONG}>{DEBT_TYPE_LABELS[DEBT_TYPES.MICROLOAN_LONG]}</Option>
            <Option value={DEBT_TYPES.DEBT_TO_PEOPLE}>{DEBT_TYPE_LABELS[DEBT_TYPES.DEBT_TO_PEOPLE]}</Option>
          </Select>
        </Form.Item>

        {displayType === DEBT_TYPES.CREDIT && (
          <>
            <Form.Item label="Сумма кредита (₽)" name="loanSum" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Ежемесячный платёж (₽)" name="monthlyPayment" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Количество платежей" name="numberOfPayments" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Дата взятия кредита" name="loanDate" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
            </Form.Item>
            <Form.Item label="Дата первого платежа" name="firstPaymentDate" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
            </Form.Item>
          </>
        )}

        {displayType === DEBT_TYPES.CREDIT_CARD && (
          <>
            <Form.Item label="Общая сумма долга (₽)" name="totalDebt" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Обязательный платёж в месяц (₽)" name="monthlyPayment" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label="Дата ежемесячного платежа"
              name="paymentDate"
              rules={[{ required: true }]}
              tooltip="Платёж вносится каждый месяц в этот день. Год нужен для построения графика."
            >
              <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" placeholder="День месяца (ежемесячно)" />
            </Form.Item>
          </>
        )}

        {displayType === DEBT_TYPES.MICROLOAN_SHORT && (
          <>
            <Form.Item label="Сумма займа (₽)" name="initialSum" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Дата взятия" name="borrowDate" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
            </Form.Item>
            <Form.Item label="Дата возврата" name="repayDate" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
            </Form.Item>
            <Form.Item label="Ставка в день (%)" name="dailyRatePercent" initialValue={0.8} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.1} style={{ width: '100%' }} />
            </Form.Item>
          </>
        )}

        {displayType === DEBT_TYPES.MICROLOAN_LONG && (
          <>
            <Form.Item label="Первоначальная сумма (₽)" name="initialSum" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Ставка в день (%)" name="dailyRatePercent" initialValue={0.8} rules={[{ required: true }]}>
              <InputNumber min={0} step={0.1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Количество платежей" name="numberOfPayments" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Сумма платежа (₽)" name="paymentAmount" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Дата первого платежа" name="firstPaymentDate" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
            </Form.Item>
          </>
        )}

        {displayType === DEBT_TYPES.DEBT_TO_PEOPLE && (
          <>
            <Form.Item label="Сколько взял (₽)" name="amount" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Какого числа взял" name="borrowDate" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
            </Form.Item>
            <Form.Item label="Какого числа должен вернуть" name="returnDate" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} format="DD.MM.YYYY" />
            </Form.Item>
          </>
        )}
      </Form>
    </Modal>
  );
}
