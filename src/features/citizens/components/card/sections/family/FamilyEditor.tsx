import { useState } from "react";
import { Input, Select } from "antd";
import { CalendarDateInput } from "../../../../../../shared/ui/CalendarDateInput";
import { useSaveSection } from "../../../../api/citizenQueries";
import {
  checkFamily,
  detailsVisible,
  familyIsDirty,
  familyToDraft,
  newFamilyDraft,
  relationshipLabels,
  type FamilyFormValues,
} from "../../../../model/family";
import { labelOptions } from "../../../../model/collection";
import type { FamilyRecord } from "../../../../model/schema";
import { CollectionForm } from "../shared/CollectionForm";
import { CollectionRow } from "../shared/CollectionRow";
import { RowField } from "../shared/RowField";
import { useCollectionEditor } from "../shared/useCollectionEditor";

type Relationship = FamilyFormValues["relationship"];

const relationshipOptions = labelOptions(relationshipLabels);

export function FamilyEditor({
  id,
  initial,
  onCancel,
  onSaved,
}: {
  id: string;
  initial: FamilyRecord[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [baseline] = useState(() => familyToDraft(initial));
  const mutation = useSaveSection(id, "family");
  const editor = useCollectionEditor({
    section: "family",
    baseline,
    createRow: newFamilyDraft,
    check: (rows) => checkFamily(rows),
    isDirty: familyIsDirty,
    dependents: { relationship: ["relationshipDetails"] },
    firstField: "fullName",
    save: (data) => mutation.mutateAsync(data),
    pending: mutation.isPending,
    onSaved,
    onCancel,
  });
  const { change, field } = editor;

  return (
    <CollectionForm form={editor.form}>
      {editor.draft.map(({ key, values }, index) => (
        <CollectionRow
          key={key}
          row={editor.row(index)}
          title={`Член семьи ${index + 1}`}
        >
          <RowField field={field(index, "fullName")} label="ФИО" required wide>
            <Input
              value={values.fullName}
              onChange={(event) =>
                change(index, "fullName", event.target.value)
              }
            />
          </RowField>
          <RowField
            field={field(index, "relationship")}
            label="Отношение к гражданину"
            required
          >
            <Select<Relationship>
              placeholder="Выберите отношение"
              virtual={false}
              options={relationshipOptions}
              value={values.relationship}
              onChange={(value) => change(index, "relationship", value)}
            />
          </RowField>
          {detailsVisible(values) && (
            <RowField
              field={field(index, "relationshipDetails")}
              label="Уточнение отношения"
              required
            >
              <Input
                placeholder="Например, тётя"
                value={values.relationshipDetails}
                onChange={(event) =>
                  change(index, "relationshipDetails", event.target.value)
                }
              />
            </RowField>
          )}
          <RowField field={field(index, "birthDate")} label="Дата рождения">
            <CalendarDateInput
              value={values.birthDate}
              onChange={(event) =>
                change(index, "birthDate", event.target.value)
              }
            />
          </RowField>
        </CollectionRow>
      ))}
    </CollectionForm>
  );
}
