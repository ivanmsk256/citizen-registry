import { useEffect, useState } from "react";
import { Alert, Form, Input, Radio, Select } from "antd";
import { CalendarDateInput } from "../../../../../../shared/ui/CalendarDateInput";
import { ApiError, errorMessage } from "../../../../api/errors";
import { useSaveSection } from "../../../../api/citizenQueries";
import {
  basicFieldErrors,
  basicFromForm,
  basicToForm,
  genderLabels,
  isBasicDirty,
  type BasicFormValues,
} from "../../../../model/basic";
import {
  labelOptions,
  UNKNOWN,
  unknownLabel,
} from "../../../../model/collection";
import {
  countryLabel,
  countryOptions,
  isCountryCode,
} from "../../../../model/countries";
import type { Basic } from "../../../../model/schema";
import { UnsavedChangesModal } from "../shared/UnsavedChangesModal";
import { EditorFooter } from "../shared/EditorFooter";
import { useDraftGuard } from "../shared/useDraftGuard";
import { validateForm } from "../shared/validateForm";
import styles from "../shared/SectionLayout.module.css";

export function BasicEditor({
  id,
  initial,
  onCancel,
  onSaved,
}: {
  id: string;
  initial: Basic;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [initialValues] = useState(() => basicToForm(initial));
  const [form] = Form.useForm<BasicFormValues>();
  const watched = Form.useWatch((values: BasicFormValues) => values, form);
  const dirty = isBasicDirty({ ...initialValues, ...watched }, initialValues);
  const mutation = useSaveSection(id, "basic");
  const [operationError, setOperationError] = useState<unknown>(null);

  /** Текущий черновик читается из формы напрямую, без ожидания перерисовки. */
  const readDraft = (): BasicFormValues => ({
    ...initialValues,
    ...form.getFieldsValue(true),
  });
  const guard = useDraftGuard({
    hasChanges: () => isBasicDirty(readDraft(), initialValues),
    pending: mutation.isPending,
    onCancel,
    onSave: () => saveFromDialog(),
  });

  // Ошибки сервера показываются у полей, когда поля снова доступны.
  useEffect(() => {
    if (!(operationError instanceof ApiError) || mutation.isPending) return;

    const isFormKey = (key: string): key is keyof BasicFormValues =>
      Object.hasOwn(initialValues, key);
    // Путь ошибки API — ["basic", имя поля формы].
    const fields = operationError.fields.flatMap(({ path, message }) => {
      const key = path[0] === "basic" ? path[1] : undefined;

      return typeof key === "string" && isFormKey(key)
        ? [{ name: key, errors: [message] }]
        : [];
    });

    form.setFields(fields);
    if (fields[0]) form.scrollToField(fields[0].name, { focus: true });
  }, [operationError, mutation.isPending, form, initialValues]);

  const submit = async (submitted: BasicFormValues): Promise<boolean> => {
    if (
      guard.isSubmitting() ||
      guard.isCommitted() ||
      !isBasicDirty(submitted, initialValues)
    )
      return false;

    guard.startSubmit();
    setOperationError(null);
    try {
      await mutation.mutateAsync(basicFromForm(submitted, initial));
      guard.markCommitted();
      onSaved();

      return true;
    } catch (error) {
      setOperationError(error);

      return false;
    } finally {
      guard.finishSubmit();
    }
  };

  // «Сохранить» в окне ухода: те же проверки формы, что и у кнопки «Сохранить».
  const saveFromDialog = async () => {
    const values = await validateForm(form);

    return values ? submit(values) : false;
  };

  const textFields = [
    ["lastName", "Фамилия", true],
    ["firstName", "Имя", true],
    ["middleName", "Отчество", false],
    ["birthDate", "Дата рождения", true],
    ["birthPlace", "Место рождения", false],
  ] as const;

  const oldCountry = initial.citizenshipCountryCode;
  const unknownCountry = oldCountry !== null && !isCountryCode(oldCountry);

  return (
    <>
      {unknownCountry && (
        <Alert
          type="warning"
          showIcon
          title={countryLabel(oldCountry)}
          description="Сохранённое значение оставлено. Новую страну выбирайте из текущего справочника."
        />
      )}
      <Form<BasicFormValues>
        form={form}
        name="basic"
        layout="vertical"
        initialValues={initialValues}
        disabled={mutation.isPending}
        scrollToFirstError={{ focus: true }}
        onFinish={(submitted) => void submit(submitted)}
        onValuesChange={() => setOperationError(null)}
      >
        <div className={styles.formGrid}>
          {textFields.map(([key, label, required]) => (
            <Form.Item
              key={key}
              name={key}
              label={label}
              required={required}
              rules={[
                {
                  validator: async () => {
                    const error = basicFieldErrors(
                      { ...initialValues, ...form.getFieldsValue(true) },
                      initial,
                    ).find((field) => field.path[1] === key);
                    if (error) throw new Error(error.message);
                  },
                },
              ]}
            >
              {key === "birthDate" ? (
                <CalendarDateInput />
              ) : (
                <Input
                  autoComplete="off"
                  placeholder={
                    key === "birthPlace"
                      ? "Укажите место рождения, как в документе, если сведения известны"
                      : undefined
                  }
                />
              )}
            </Form.Item>
          ))}
          <Form.Item name="gender" label="Пол">
            <Radio.Group
              options={[
                ...labelOptions(genderLabels),
                { value: UNKNOWN, label: unknownLabel },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="citizenshipCountryCode"
            label="Гражданство"
            rules={[
              {
                validator: async () => {
                  const error = basicFieldErrors(
                    { ...initialValues, ...form.getFieldsValue(true) },
                    initial,
                  ).find((field) => field.path[1] === "citizenshipCountryCode");
                  if (error) throw new Error(error.message);
                },
              },
            ]}
          >
            <Select
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Не указано"
              options={
                unknownCountry
                  ? [
                      { value: oldCountry, label: countryLabel(oldCountry) },
                      ...countryOptions,
                    ]
                  : countryOptions
              }
            />
          </Form.Item>
        </div>
        {operationError !== null && (
          <Alert
            type="error"
            showIcon
            role="alert"
            title={errorMessage(operationError)}
          />
        )}
        <EditorFooter
          pending={mutation.isPending}
          dirty={dirty}
          onCancel={guard.requestCancel}
        />
      </Form>
      <UnsavedChangesModal {...guard.dialog} />
    </>
  );
}
