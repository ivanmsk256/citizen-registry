import { Button } from "antd";
import { formatDate } from "../../../../../../shared/lib/format";
import { withRowKeys } from "../../../../model/collection";
import { documentTypeLabels } from "../../../../model/documents";
import type { Citizen } from "../../../../model/schema";
import {
  EmptyState,
  RecordList,
  RecordRow,
  SectionHeading,
} from "../shared/SectionView";
import { useSectionEditing } from "../shared/useSectionEditing";
import { DocumentsEditor } from "./DocumentsEditor";

export function DocumentsSection({ citizen }: { citizen: Citizen }) {
  const editing = useSectionEditing<Citizen["documents"]>();
  const documents = citizen.documents;

  return (
    <>
      <SectionHeading
        title="Документы"
        description="Сохранённые документы гражданина"
        action={
          editing.snapshot === null && (
            <Button
              id={editing.openButtonId}
              onClick={() => editing.open(documents)}
            >
              {documents.length ? "Редактировать" : "Добавить документ"}
            </Button>
          )
        }
      />
      {editing.alert}
      {editing.snapshot !== null ? (
        <DocumentsEditor
          id={citizen.id}
          initial={editing.snapshot}
          onCancel={editing.close}
          onSaved={editing.saved}
        />
      ) : documents.length === 0 ? (
        <EmptyState>Документы не добавлены</EmptyState>
      ) : (
        <RecordList>
          {withRowKeys(documents).map(({ key, value }) => (
            <RecordRow
              key={key}
              // Серия и номер — привычная запись документа; серия без значения уходит в мету.
              title={
                <>
                  {value.series && `${value.series} `}№{" "}
                  <span>{value.number}</span>
                </>
              }
              tag={documentTypeLabels[value.type]}
              meta={[
                ...(value.type === "other"
                  ? [
                      {
                        label: "Название",
                        value: value.otherName,
                        fallback: "Не указано",
                      },
                    ]
                  : []),
                ...(value.series
                  ? []
                  : [{ label: "Серия", value: null, fallback: "Не указана" }]),
                {
                  label: "Дата выдачи",
                  value: value.issuedAt && formatDate(value.issuedAt),
                  fallback: "Не указано",
                },
                {
                  label: "Срок действия до",
                  value: value.expiresAt && formatDate(value.expiresAt),
                  fallback: "Не указано",
                },
                {
                  label: "Кем выдан",
                  value: value.issuer,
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
