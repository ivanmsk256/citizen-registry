import { Button } from "antd";
import { formatDate } from "../../../../../../shared/lib/format";
import { withRowKeys } from "../../../../model/collection";
import { relationshipText } from "../../../../model/family";
import type { Citizen } from "../../../../model/schema";
import {
  EmptyState,
  RecordList,
  RecordRow,
  SectionHeading,
} from "../shared/SectionView";
import { useSectionEditing } from "../shared/useSectionEditing";
import { FamilyEditor } from "./FamilyEditor";

export function FamilySection({ citizen }: { citizen: Citizen }) {
  const editing = useSectionEditing<Citizen["family"]>();
  const records = citizen.family;

  return (
    <>
      <SectionHeading
        title="Члены семьи"
        description="Родственники гражданина"
        action={
          editing.snapshot === null && (
            <Button
              id={editing.openButtonId}
              onClick={() => editing.open(records)}
            >
              {records.length ? "Редактировать" : "Добавить запись"}
            </Button>
          )
        }
      />
      {editing.alert}
      {editing.snapshot !== null ? (
        <FamilyEditor
          id={citizen.id}
          initial={editing.snapshot}
          onCancel={editing.close}
          onSaved={editing.saved}
        />
      ) : records.length === 0 ? (
        <EmptyState>Сведения о членах семьи не добавлены</EmptyState>
      ) : (
        <RecordList>
          {withRowKeys(records).map(({ key, value }) => (
            <RecordRow
              key={key}
              title={value.fullName}
              tag={relationshipText(value)}
              meta={[
                {
                  label: "Дата рождения",
                  value: value.birthDate && formatDate(value.birthDate),
                  fallback: "Не указано",
                },
              ]}
            />
          ))}
        </RecordList>
      )}
    </>
  );
}
