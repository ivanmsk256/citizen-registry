import { Button } from "antd";
import { formatDate } from "../../../../../../shared/lib/format";
import { unknownLabel, withRowKeys } from "../../../../model/collection";
import { employmentStatusLabels } from "../../../../model/employment";
import type { Citizen } from "../../../../model/schema";
import {
  EmptyState,
  RecordList,
  RecordRow,
  SectionHeading,
} from "../shared/SectionView";
import { useSectionEditing } from "../shared/useSectionEditing";
import { EmploymentEditor } from "./EmploymentEditor";

export function EmploymentSection({ citizen }: { citizen: Citizen }) {
  const editing = useSectionEditing<Citizen["employment"]>();
  const records = citizen.employment;

  return (
    <>
      <SectionHeading
        title="Трудовая деятельность"
        description="Места работы и виды деятельности"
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
        <EmploymentEditor
          id={citizen.id}
          initial={editing.snapshot}
          onCancel={editing.close}
          onSaved={editing.saved}
        />
      ) : records.length === 0 ? (
        <EmptyState>Сведения о трудовой деятельности не добавлены</EmptyState>
      ) : (
        <RecordList>
          {withRowKeys(records).map(({ key, value }) => (
            <RecordRow
              key={key}
              title={value.organization}
              tag={
                value.status
                  ? employmentStatusLabels[value.status]
                  : unknownLabel
              }
              meta={[
                {
                  label: "Должность / вид деятельности",
                  value: value.position,
                  fallback: "Не указана",
                },
                {
                  label: "Начало",
                  value: value.startedAt && formatDate(value.startedAt),
                  fallback: "Не указано",
                },
                {
                  label: "Окончание",
                  value: value.endedAt && formatDate(value.endedAt),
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
