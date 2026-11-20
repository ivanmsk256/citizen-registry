import { useState } from "react";
import { Input, Select } from "antd";
import { useSaveSection } from "../../../../api/citizenQueries";
import {
  labelOptions,
  UNKNOWN,
  unknownLabel,
} from "../../../../model/collection";
import {
  checkEducation,
  educationIsDirty,
  educationLevelLabels,
  educationStatusLabels,
  educationToDraft,
  graduationYearVisible,
  newEducationDraft,
  type EducationFormValues,
} from "../../../../model/education";
import type { EducationRecord } from "../../../../model/schema";
import { CollectionForm } from "../shared/CollectionForm";
import { CollectionRow } from "../shared/CollectionRow";
import { RowField } from "../shared/RowField";
import { useCollectionEditor } from "../shared/useCollectionEditor";

type Level = EducationFormValues["level"];
type Status = EducationFormValues["status"];

const unknownOption = { value: UNKNOWN, label: unknownLabel } as const;
const levelOptions = [...labelOptions(educationLevelLabels), unknownOption];
const statusOptions = [...labelOptions(educationStatusLabels), unknownOption];

export function EducationEditor({
  id,
  initial,
  onCancel,
  onSaved,
}: {
  id: string;
  initial: EducationRecord[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [baseline] = useState(() => educationToDraft(initial));
  const mutation = useSaveSection(id, "education");
  const editor = useCollectionEditor({
    section: "education",
    baseline,
    createRow: newEducationDraft,
    check: (rows) => checkEducation(rows),
    isDirty: educationIsDirty,
    dependents: { status: ["graduationYear"] },
    firstField: "institution",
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
          title={`Запись об образовании ${index + 1}`}
        >
          <RowField
            field={field(index, "institution")}
            label="Учебное заведение"
            required
            wide
          >
            <Input
              value={values.institution}
              onChange={(event) =>
                change(index, "institution", event.target.value)
              }
            />
          </RowField>
          <RowField
            field={field(index, "level")}
            label="Уровень образования"
            required
          >
            <Select<Level>
              placeholder="Выберите уровень"
              virtual={false}
              options={levelOptions}
              value={values.level}
              onChange={(value) => change(index, "level", value)}
            />
          </RowField>
          <RowField
            field={field(index, "specialty")}
            label="Специальность / направление"
          >
            <Input
              value={values.specialty}
              onChange={(event) =>
                change(index, "specialty", event.target.value)
              }
            />
          </RowField>
          <RowField
            field={field(index, "status")}
            label="Статус обучения"
            required
          >
            <Select<Status>
              placeholder="Выберите статус"
              virtual={false}
              options={statusOptions}
              value={values.status}
              onChange={(value) => change(index, "status", value)}
            />
          </RowField>
          {graduationYearVisible(values) && (
            <RowField
              field={field(index, "graduationYear")}
              label="Год окончания"
            >
              <Input
                inputMode="numeric"
                placeholder="ГГГГ"
                value={values.graduationYear}
                onChange={(event) =>
                  change(index, "graduationYear", event.target.value)
                }
              />
            </RowField>
          )}
        </CollectionRow>
      ))}
    </CollectionForm>
  );
}
