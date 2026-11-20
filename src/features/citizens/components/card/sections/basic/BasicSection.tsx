import { Button } from "antd";
import { formatDate } from "../../../../../../shared/lib/format";
import { genderLabels } from "../../../../model/basic";
import { unknownLabel } from "../../../../model/collection";
import { countryLabel } from "../../../../model/countries";
import type { Basic, Citizen } from "../../../../model/schema";
import { Details, SectionHeading, ValueOr } from "../shared/SectionView";
import { useSectionEditing } from "../shared/useSectionEditing";
import { BasicEditor } from "./BasicEditor";

export function BasicSection({ citizen }: { citizen: Citizen }) {
  const editing = useSectionEditing<Basic>();
  const basic = citizen.basic;

  return (
    <>
      <SectionHeading
        title="Основные сведения"
        description="Идентификационные данные гражданина"
        action={
          editing.snapshot === null && (
            <Button
              id={editing.openButtonId}
              onClick={() => editing.open(basic)}
            >
              Редактировать
            </Button>
          )
        }
      />
      {editing.alert}
      {editing.snapshot !== null ? (
        <BasicEditor
          id={citizen.id}
          initial={editing.snapshot}
          onCancel={editing.close}
          onSaved={editing.saved}
        />
      ) : (
        <Details
          items={[
            { key: "lastName", label: "Фамилия", children: basic.lastName },
            { key: "firstName", label: "Имя", children: basic.firstName },
            {
              key: "middleName",
              label: "Отчество",
              children: (
                <ValueOr value={basic.middleName} fallback="Не указано" />
              ),
            },
            {
              key: "birthDate",
              label: "Дата рождения",
              children: formatDate(basic.birthDate),
            },
            {
              key: "gender",
              label: "Пол",
              children: (
                <ValueOr
                  value={basic.gender && genderLabels[basic.gender]}
                  fallback={unknownLabel}
                />
              ),
            },
            {
              key: "citizenship",
              label: "Гражданство",
              children: (
                <ValueOr
                  value={
                    basic.citizenshipCountryCode &&
                    countryLabel(basic.citizenshipCountryCode)
                  }
                  fallback="Не указано"
                />
              ),
            },
            {
              key: "birthPlace",
              label: "Место рождения",
              children: (
                <ValueOr value={basic.birthPlace} fallback="Не указано" />
              ),
            },
          ]}
        />
      )}
    </>
  );
}
