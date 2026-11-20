import { useState } from "react";
import { Input, Select } from "antd";
import { CalendarDateInput } from "../../../../../../shared/ui/CalendarDateInput";
import { useSaveSection } from "../../../../api/citizenQueries";
import {
  labelOptions,
  UNKNOWN,
  unknownLabel,
} from "../../../../model/collection";
import {
  checkEmployment,
  employmentIsDirty,
  employmentStatusLabels,
  employmentToDraft,
  endedAtVisible,
  newEmploymentDraft,
  type EmploymentFormValues,
} from "../../../../model/employment";
import type { EmploymentRecord } from "../../../../model/schema";
import { CollectionForm } from "../shared/CollectionForm";
import { CollectionRow } from "../shared/CollectionRow";
import { RowField } from "../shared/RowField";
import { useCollectionEditor } from "../shared/useCollectionEditor";

type Status = EmploymentFormValues["status"];

const statusOptions = [
  ...labelOptions(employmentStatusLabels),
  { value: UNKNOWN, label: unknownLabel },
];

export function EmploymentEditor({
  id,
  initial,
  onCancel,
  onSaved,
}: {
  id: string;
  initial: EmploymentRecord[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [baseline] = useState(() => employmentToDraft(initial));
  const mutation = useSaveSection(id, "employment");
  const editor = useCollectionEditor({
    section: "employment",
    baseline,
    createRow: newEmploymentDraft,
    check: (rows) => checkEmployment(rows),
    isDirty: employmentIsDirty,
    dependents: { status: ["endedAt"], startedAt: ["endedAt"] },
    firstField: "organization",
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
          title={`Место работы ${index + 1}`}
        >
          <RowField
            field={field(index, "organization")}
            label="Организация / место работы"
            required
            wide
          >
            <Input
              value={values.organization}
              onChange={(event) =>
                change(index, "organization", event.target.value)
              }
            />
          </RowField>
          <RowField
            field={field(index, "position")}
            label="Должность / вид деятельности"
          >
            <Input
              value={values.position}
              onChange={(event) =>
                change(index, "position", event.target.value)
              }
            />
          </RowField>
          <RowField field={field(index, "status")} label="Статус" required>
            <Select<Status>
              placeholder="Выберите статус"
              virtual={false}
              options={statusOptions}
              value={values.status}
              onChange={(value) => change(index, "status", value)}
            />
          </RowField>
          <RowField field={field(index, "startedAt")} label="Дата начала">
            <CalendarDateInput
              value={values.startedAt}
              onChange={(event) =>
                change(index, "startedAt", event.target.value)
              }
            />
          </RowField>
          {endedAtVisible(values) && (
            <RowField field={field(index, "endedAt")} label="Дата окончания">
              <CalendarDateInput
                value={values.endedAt}
                onChange={(event) =>
                  change(index, "endedAt", event.target.value)
                }
              />
            </RowField>
          )}
        </CollectionRow>
      ))}
    </CollectionForm>
  );
}
