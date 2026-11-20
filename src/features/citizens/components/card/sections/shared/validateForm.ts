import type { FormInstance } from "antd";

/**
 * Проверка правил формы Ant вне onFinish (из окна ухода). При ошибке поле
 * получает фокус, как при обычной отправке, и возвращается undefined.
 */
export async function validateForm<Values>(
  form: FormInstance<Values>,
): Promise<Values | undefined> {
  try {
    return await form.validateFields();
  } catch (error) {
    const first = (error as { errorFields?: { name: (string | number)[] }[] })
      .errorFields?.[0];
    if (first) form.scrollToField(first.name, { focus: true });

    return undefined;
  }
}
