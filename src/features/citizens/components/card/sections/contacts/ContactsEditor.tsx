import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Form, Input, Select } from "antd";
import { useSaveSection } from "../../../../api/citizenQueries";
import {
  ApiError,
  errorMessage,
  type FieldError,
} from "../../../../api/errors";
import {
  checkContacts,
  emailFormatError,
  isContactsDirty,
} from "../../../../model/contacts";
import {
  countryLabel,
  countryOptions,
  isCountryCode,
} from "../../../../model/countries";
import {
  isRegionCode,
  regionLabel,
  russianRegions,
} from "../../../../model/regions";
import type { Contacts } from "../../../../model/schema";
import { UnsavedChangesModal } from "../shared/UnsavedChangesModal";
import { EditorFooter } from "../shared/EditorFooter";
import { useDraftGuard } from "../shared/useDraftGuard";
import { validateForm } from "../shared/validateForm";
import styles from "../shared/SectionLayout.module.css";

const textInputValue = (value: string | null) => ({ value: value ?? "" });

function regionInputValue(region: Contacts["region"], russian: boolean) {
  if (region?.kind === "ru") return { value: region.code };
  if (!russian) return { value: region?.value ?? "" };

  // Сохранённому текстовому региону нужно своё значение Select вне ISO-вариантов.
  return { value: region ? "saved:text" : undefined };
}

export function ContactsEditor({
  id,
  initial,
  onCancel,
  onSaved,
}: {
  id: string;
  initial: Contacts;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [form] = Form.useForm<Contacts>();
  const watched = Form.useWatch((values: Contacts) => values, form);
  const values = { ...initial, ...watched };
  const { residenceCountryCode: country, region } = values;
  const dirty = isContactsDirty(values, initial);
  const lastCountry = useRef(initial.residenceCountryCode);
  const [operationError, setOperationError] = useState<unknown>(null);
  const mutation = useSaveSection(id, "contacts");

  /** Текущий черновик читается из формы напрямую, без ожидания перерисовки. */
  const readDraft = (): Contacts => ({
    ...initial,
    ...form.getFieldsValue(true),
  });
  const guard = useDraftGuard({
    hasChanges: () => isContactsDirty(readDraft(), initial),
    pending: mutation.isPending,
    onCancel,
    onSave: async () => ((await validateForm(form)) ? submit() : false),
  });

  const showFieldErrors = useCallback(
    (errors: FieldError[]) => {
      const fields = errors.flatMap(({ path, message }) => {
        const [section, field] = path;

        return section === "contacts" &&
          typeof field === "string" &&
          Object.hasOwn(initial, field)
          ? [{ name: field as keyof Contacts, errors: [message] }]
          : [];
      });
      form.setFields(fields);
      if (fields[0]) form.scrollToField(fields[0].name, { focus: true });
    },
    [form, initial],
  );

  useEffect(() => {
    if (operationError instanceof ApiError && !mutation.isPending) {
      showFieldErrors(operationError.fields);
    }
  }, [mutation.isPending, operationError, showFieldErrors]);

  const submit = async (): Promise<boolean> => {
    if (guard.isSubmitting() || guard.isCommitted()) return false;
    const draft = readDraft();
    if (!isContactsDirty(draft, initial)) return false;

    setOperationError(null);
    const { data, errors } = checkContacts(draft, initial);
    if (errors.length) {
      showFieldErrors(errors);

      return false;
    }

    guard.startSubmit();
    try {
      await mutation.mutateAsync(data);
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

  const unknownCountry = country !== null && !isCountryCode(country);
  const unknownRegion = region?.kind === "ru" && !isRegionCode(region.code);
  const russian = country === "RU";

  return (
    <>
      <Form<Contacts>
        form={form}
        name="contacts"
        layout="vertical"
        initialValues={initial}
        disabled={mutation.isPending}
        scrollToFirstError={{ focus: true }}
        onFinish={() => void submit()}
        onValuesChange={(_changed: Partial<Contacts>, current: Contacts) => {
          const nextCountry = current.residenceCountryCode;
          if (nextCountry !== lastCountry.current) {
            lastCountry.current = nextCountry;
            form.setFields([{ name: "region", value: null, errors: [] }]);
          }
          setOperationError(null);
        }}
      >
        <div className={styles.formGrid}>
          <Form.Item
            name="phone"
            label="Телефон"
            getValueProps={textInputValue}
          >
            <Input type="tel" placeholder="+7 (000) 000-00-00" />
          </Form.Item>
          <Form.Item
            name="email"
            label="Электронная почта"
            getValueProps={textInputValue}
            rules={[
              {
                type: "email",
                message: emailFormatError,
                transform: (value: string | null) => {
                  const email = value?.trim() ?? "";

                  return value === initial.email || email.length > 254
                    ? ""
                    : email;
                },
              },
            ]}
          >
            <Input inputMode="email" placeholder="name@example.com" />
          </Form.Item>
          <Form.Item
            name="residenceCountryCode"
            label="Страна проживания"
            getValueProps={(value: string | null) => ({
              value: value ?? undefined,
            })}
            getValueFromEvent={(value: string | undefined) => value ?? null}
            extra={unknownCountry ? countryLabel(country) : undefined}
          >
            <Select
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Выберите страну"
              options={countryOptions}
              labelRender={({ label }) => label ?? country}
            />
          </Form.Item>
          <Form.Item
            name="region"
            label="Регион / область / штат"
            extra={unknownRegion ? regionLabel(region) : undefined}
            getValueProps={(value: Contacts["region"]) =>
              regionInputValue(value, russian)
            }
            getValueFromEvent={(
              input: string | React.ChangeEvent<HTMLInputElement> | undefined,
            ) => {
              if (typeof input === "string") return { kind: "ru", code: input };
              const value = input?.target.value;

              return value ? { kind: "text", value } : null;
            }}
          >
            {russian ? (
              <Select
                allowClear
                showSearch={{ optionFilterProp: "label" }}
                placeholder="Выберите регион"
                options={russianRegions}
                labelRender={({ label, value }) =>
                  label ?? (unknownRegion ? value : regionLabel(region))
                }
              />
            ) : (
              <Input
                disabled={
                  mutation.isPending || (country === null && region === null)
                }
              />
            )}
          </Form.Item>
          {country !== initial.residenceCountryCode && (
            <Alert
              className={styles.fullWidth}
              type="info"
              showIcon
              title="Страна изменена. Проверьте населённый пункт и адрес"
            />
          )}
          <Form.Item
            name="locality"
            label="Населённый пункт"
            getValueProps={textInputValue}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="address"
            label="Адрес проживания"
            className={styles.fullWidth}
            getValueProps={textInputValue}
          >
            <Input.TextArea rows={3} />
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
