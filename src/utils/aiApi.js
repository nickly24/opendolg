import { AI_BASE_URL, AI_DEFAULT_MODEL } from '../constants/ai';

/**
 * Стриминг чата через AITUNNEL (OpenAI-совместимый API).
 * Вызывает onChunk(contentDelta) по мере поступления кусков текста.
 */
export async function streamChat({ apiKey, messages, model = AI_DEFAULT_MODEL, onChunk, systemContext }) {
  const url = `${AI_BASE_URL}/chat/completions`;
  const body = {
    model,
    messages: systemContext ? [{ role: 'system', content: systemContext }, ...messages] : messages,
    stream: true,
    max_tokens: 8000,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: { message: res.statusText } }));
    throw new Error(err?.error?.message || `Ошибка ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6);
        if (data === '[DONE]') continue;
        try {
          const json = JSON.parse(data);
          const content = json?.choices?.[0]?.delta?.content;
          if (typeof content === 'string' && content.length > 0 && onChunk) {
            onChunk(content);
          }
        } catch (_) {}
      }
    }
  }
}

/**
 * Формирует системный контекст с информацией о долгах для ИИ.
 */
export function buildDebtsContext(debts, getScheduleForDebt) {
  if (!debts?.length) {
    return 'Ты помощник по учёту долгов. У пользователя пока нет добавленных долгов. Отвечай кратко, помогай советами по планированию бюджета и погашению долгов.';
  }
  const summary = debts.map((d) => {
    const schedule = getScheduleForDebt(d);
    const paid = schedule.filter((p) => p.paid).length;
    const total = schedule.length;
    const totalSum = schedule.reduce((s, p) => s + p.amount, 0);
    const paidSum = schedule.filter((p) => p.paid).reduce((s, p) => s + p.amount, 0);
    return {
      название: d.name,
      тип: d.type,
      платежей: `${paid} из ${total}`,
      всего_к_выплате_руб: Math.round(totalSum * 100) / 100,
      уже_внесено_руб: Math.round(paidSum * 100) / 100,
      ближайшие_платежи: schedule.filter((p) => !p.paid).slice(0, 3).map((p) => ({ дата: p.date, сумма: p.amount })),
    };
  });
  return `Ты помощник по учёту долгов. У пользователя следующие долги (актуальные данные в JSON):
${JSON.stringify(summary, null, 2)}

Отвечай на вопросы о долгах, давай рекомендации: что погасить в первую очередь, как планировать платежи, как снизить нагрузку. Можно ссылаться на конкретные долги по названию. Отвечай на русском, кратко и по делу.`;
}
