// Типы долгов для личного учёта

export const DEBT_TYPES = {
  CREDIT: 'credit',
  CREDIT_CARD: 'credit_card',
  MICROLOAN_SHORT: 'microloan_short',
  MICROLOAN_LONG: 'microloan_long',
  DEBT_TO_PEOPLE: 'debt_to_people', // Долг людям
};

export const DEBT_TYPE_LABELS = {
  [DEBT_TYPES.CREDIT]: 'Кредит',
  [DEBT_TYPES.CREDIT_CARD]: 'Кредитная карта',
  [DEBT_TYPES.MICROLOAN_SHORT]: 'Микрозайм (короткий)',
  [DEBT_TYPES.MICROLOAN_LONG]: 'Микрозайм (длинный)',
  [DEBT_TYPES.DEBT_TO_PEOPLE]: 'Долг людям',
};

export const STORAGE_KEY = 'debts_app_data';
