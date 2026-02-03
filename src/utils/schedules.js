import dayjs from 'dayjs';
import { DEBT_TYPES } from '../constants/debtTypes';

/**
 * Генерирует график платежей для каждого типа долга.
 * Все даты с годом для корректного расчёта.
 */

// Кредит: ежемесячный платёж в одну и ту же дату (день месяца из firstPaymentDate), количество платежей
export function getCreditSchedule(debt) {
  const { monthlyPayment, numberOfPayments, firstPaymentDate } = debt;
  const schedule = [];
  let date = dayjs(firstPaymentDate);
  for (let i = 0; i < numberOfPayments; i++) {
    schedule.push({
      date: date.format('YYYY-MM-DD'),
      amount: monthlyPayment,
      paid: debt.paidDates && debt.paidDates.includes(date.format('YYYY-MM-DD')),
      index: i + 1,
    });
    date = date.add(1, 'month');
  }
  return schedule;
}

// Кредитная карта: ежемесячный обязательный платёж в указанную дату (день месяца)
export function getCreditCardSchedule(debt) {
  const { totalDebt, monthlyPayment, paymentDate } = debt;
  // paymentDate — строка YYYY-MM-DD, используем день месяца
  const dayOfMonth = dayjs(paymentDate).date();
  const start = dayjs(paymentDate).startOf('month');
  const schedule = [];
  let remaining = totalDebt;
  let date = start.date(dayOfMonth);
  let index = 1;
  while (remaining > 0 && index <= 600) {
    const amount = Math.min(monthlyPayment, remaining);
    schedule.push({
      date: date.format('YYYY-MM-DD'),
      amount,
      paid: debt.paidDates && debt.paidDates.includes(date.format('YYYY-MM-DD')),
      index,
    });
    remaining -= amount;
    date = date.add(1, 'month');
    index++;
  }
  return schedule;
}

// Микрозайм короткий: один платёж в дату возврата. Сумма = начальная * (1 + ставка_в_день/100 * кол-во дней)
export function getMicroloanShortSchedule(debt) {
  const { borrowDate, repayDate, dailyRatePercent, initialSum } = debt;
  const start = dayjs(borrowDate);
  const end = dayjs(repayDate);
  const days = end.diff(start, 'day');
  const amount = initialSum * (1 + (dailyRatePercent / 100) * days);
  const dateStr = end.format('YYYY-MM-DD');
  return [{
    date: dateStr,
    amount: Math.round(amount * 100) / 100,
    paid: debt.paidDates && debt.paidDates.includes(dateStr),
    index: 1,
  }];
}

// Микрозайм длинный: платёж раз в 14 дней (1-го — следующий 15-го и т.д.)
export function getMicroloanLongSchedule(debt) {
  const { firstPaymentDate, numberOfPayments, paymentAmount } = debt;
  const schedule = [];
  let date = dayjs(firstPaymentDate);
  for (let i = 0; i < numberOfPayments; i++) {
    schedule.push({
      date: date.format('YYYY-MM-DD'),
      amount: paymentAmount,
      paid: debt.paidDates && debt.paidDates.includes(date.format('YYYY-MM-DD')),
      index: i + 1,
    });
    date = date.add(14, 'day');
  }
  return schedule;
}

// Долг людям: сколько взял, какого числа взял, какого числа должен вернуть — один платёж
export function getDebtToPeopleSchedule(debt) {
  const { amount, returnDate } = debt;
  const dateStr = dayjs(returnDate).format('YYYY-MM-DD');
  return [{
    date: dateStr,
    amount,
    paid: debt.paidDates && debt.paidDates.includes(dateStr),
    index: 1,
  }];
}

export function getScheduleForDebt(debt) {
  switch (debt.type) {
    case DEBT_TYPES.CREDIT:
      return getCreditSchedule(debt);
    case DEBT_TYPES.CREDIT_CARD:
      return getCreditCardSchedule(debt);
    case DEBT_TYPES.MICROLOAN_SHORT:
      return getMicroloanShortSchedule(debt);
    case DEBT_TYPES.MICROLOAN_LONG:
      return getMicroloanLongSchedule(debt);
    case DEBT_TYPES.DEBT_TO_PEOPLE:
      return getDebtToPeopleSchedule(debt);
    default:
      return [];
  }
}

/** Долг полностью погашен (все платежи отмечены как внесённые) */
export function isDebtClosed(debt) {
  const schedule = getScheduleForDebt(debt);
  return schedule.length > 0 && schedule.every((p) => p.paid);
}

/** Дата, когда долг был взят / появился (для графика динамики) */
export function getDebtStartDate(debt) {
  switch (debt.type) {
    case DEBT_TYPES.CREDIT:
      return debt.loanDate;
    case DEBT_TYPES.CREDIT_CARD:
      return debt.paymentDate;
    case DEBT_TYPES.MICROLOAN_SHORT:
      return debt.borrowDate;
    case DEBT_TYPES.MICROLOAN_LONG:
      return dayjs(debt.firstPaymentDate).subtract(14, 'day').format('YYYY-MM-DD');
    case DEBT_TYPES.DEBT_TO_PEOPLE:
      return debt.borrowDate;
    default:
      return null;
  }
}

/** Все платежи по всем долгам, с датой начала долга для каждого */
export function getAllPayments(debts) {
  const items = [];
  debts.forEach((debt) => {
    const schedule = getScheduleForDebt(debt);
    const debtStartDate = getDebtStartDate(debt);
    schedule.forEach((p) => {
      items.push({
        debtId: debt.id,
        debtName: debt.name,
        debtType: debt.type,
        debtStartDate,
        ...p,
      });
    });
  });
  return items.sort((a, b) => a.date.localeCompare(b.date));
}
