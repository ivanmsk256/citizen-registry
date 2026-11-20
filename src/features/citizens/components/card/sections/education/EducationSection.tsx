import { Button } from "antd";
import {
  educationLevelLabels,
  educationStatusLabels,
} from "../../../../model/education";
import { unknownLabel, withRowKeys } from "../../../../model/collection";
import type { Citizen } from "../../../../model/schema";
import {
  EmptyState,
  RecordList,
  RecordRow,
  SectionHeading,
} from "../shared/SectionView";
import { useSectionEditing } from "../shared/useSectionEditing";
import { EducationEditor } from "./EducationEditor";

export function EducationSection({ citizen }: { citizen: Citizen }) {
  const editing = useSectionEditing<Citizen["education"]>();
  const records = citizen.education;

  return (
    <>
      <SectionHeading
        title="Образование"
        description="Учебные заведения и полученные специальности"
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
        <EducationEditor
          id={citizen.id}
          initial={editing.snapshot}
          onCancel={editing.close}
          onSaved={editing.saved}
        />
      ) : records.length === 0 ? (
        <EmptyState>Сведения об образовании не добавлены</EmptyState>
      ) : (
        <RecordList>
          {withRowKeys(records).map(({ key, value }) => (
            <RecordRow
              key={key}
              title={value.institution}
              // Статус берётся из сохранённого значения, а не выводится из года.
              tag={
                value.status
                  ? educationStatusLabels[value.status]
                  : unknownLabel
              }
              meta={[
                {
                  label: "Уровень",
                  value: value.level && educationLevelLabels[value.level],
                  fallback: unknownLabel,
                },
                {
                  label: "Специальность",
                  value: value.specialty,
                  fallback: "Не указана",
                },
                {
                  label: "Год окончания",
                  value: value.graduationYear,
                  fallback: "Не указан",
                },
              ]}
            />
          ))}
        </RecordList>
      )}
    </>
  );
}
