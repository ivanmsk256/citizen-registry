import { useState } from "react";
import { Input, Select } from "antd";
import { CalendarDateInput } from "../../../../../../shared/ui/CalendarDateInput";
import { useSaveSection } from "../../../../api/citizenQueries";
import {
  checkDocuments,
  documentsAreDirty,
  documentsToDraft,
  documentTypeLabels,
  newDocumentDraft,
  otherNameVisible,
  type DocumentFormValues,
} from "../../../../model/documents";
import { labelOptions } from "../../../../model/collection";
import type { CitizenDocument } from "../../../../model/schema";
import { CollectionForm } from "../shared/CollectionForm";
import { CollectionRow } from "../shared/CollectionRow";
import { RowField } from "../shared/RowField";
import { useCollectionEditor } from "../shared/useCollectionEditor";

type DocumentType = DocumentFormValues["type"];

const typeOptions = labelOptions(documentTypeLabels);

const textFields = [
  ["number", "Номер", true],
  ["series", "Серия", false],
  ["issuer", "Кем выдан", false],
] as const;

const dateFields = [
  ["issuedAt", "Дата выдачи"],
  ["expiresAt", "Срок действия до"],
] as const;

export function DocumentsEditor({
  id,
  initial,
  onCancel,
  onSaved,
}: {
  id: string;
  initial: CitizenDocument[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [baseline] = useState(() => documentsToDraft(initial));
  const mutation = useSaveSection(id, "documents");
  const editor = useCollectionEditor({
    section: "documents",
    baseline,
    createRow: newDocumentDraft,
    check: (rows) => checkDocuments(rows),
    isDirty: documentsAreDirty,
    dependents: { type: ["otherName"], issuedAt: ["expiresAt"] },
    firstField: "type",
    save: (data) => mutation.mutateAsync(data),
    pending: mutation.isPending,
    onSaved,
    onCancel,
  });
  const { change, field } = editor;

  return (
    <CollectionForm form={editor.form} addLabel="Добавить документ">
      {editor.draft.map(({ key, values }, index) => {
        const title = `Документ ${index + 1}`;

        return (
          <CollectionRow
            key={key}
            row={editor.row(index)}
            title={title}
            removeLabel={`Удалить документ ${index + 1}`}
            moveLabels={{ up: `${title} выше`, down: `${title} ниже` }}
          >
            <RowField
              field={field(index, "type")}
              label="Тип документа"
              required
            >
              <Select<DocumentType>
                placeholder="Выберите тип"
                virtual={false}
                options={typeOptions}
                value={values.type}
                onChange={(value) => change(index, "type", value)}
              />
            </RowField>
            {otherNameVisible(values) && (
              <RowField
                field={field(index, "otherName")}
                label="Название документа"
                required
              >
                <Input
                  value={values.otherName}
                  onChange={(event) =>
                    change(index, "otherName", event.target.value)
                  }
                />
              </RowField>
            )}
            {textFields.map(([name, label, required]) => (
              <RowField
                key={name}
                field={field(index, name)}
                label={label}
                required={required}
              >
                <Input
                  value={values[name]}
                  onChange={(event) => change(index, name, event.target.value)}
                />
              </RowField>
            ))}
            {dateFields.map(([name, label]) => (
              <RowField key={name} field={field(index, name)} label={label}>
                <CalendarDateInput
                  value={values[name]}
                  onChange={(event) => change(index, name, event.target.value)}
                />
              </RowField>
            ))}
          </CollectionRow>
        );
      })}
    </CollectionForm>
  );
}
