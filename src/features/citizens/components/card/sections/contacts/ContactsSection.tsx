import { Button } from "antd";
import { countryLabel } from "../../../../model/countries";
import { regionLabel } from "../../../../model/regions";
import type { Citizen, Contacts } from "../../../../model/schema";
import { Details, SectionHeading, ValueOr } from "../shared/SectionView";
import { useSectionEditing } from "../shared/useSectionEditing";
import { ContactsEditor } from "./ContactsEditor";

export function ContactsSection({ citizen }: { citizen: Citizen }) {
  const editing = useSectionEditing<Contacts>();
  const { phone, email, residenceCountryCode, region, locality, address } =
    citizen.contacts;
  const addressParts = [
    residenceCountryCode === null ? null : countryLabel(residenceCountryCode),
    region ? regionLabel(region) : null,
    locality,
    address,
  ].filter(Boolean);

  return (
    <>
      <SectionHeading
        title="Контактная информация"
        description="Способы связи и адрес гражданина"
        action={
          editing.snapshot === null && (
            <Button
              id={editing.openButtonId}
              onClick={() => editing.open(citizen.contacts)}
            >
              Редактировать
            </Button>
          )
        }
      />
      {editing.alert}
      {editing.snapshot !== null ? (
        <ContactsEditor
          id={citizen.id}
          initial={editing.snapshot}
          onCancel={editing.close}
          onSaved={editing.saved}
        />
      ) : (
        <Details
          items={[
            {
              key: "phone",
              label: "Телефон",
              children: <ValueOr value={phone} fallback="Не указан" />,
            },
            {
              key: "email",
              label: "Электронная почта",
              children: <ValueOr value={email} fallback="Не указана" />,
            },
            {
              key: "address",
              label: "Адрес проживания",
              wide: true,
              children: (
                <ValueOr
                  value={addressParts.join(", ")}
                  fallback="Адрес не указан"
                />
              ),
            },
          ]}
        />
      )}
    </>
  );
}
