import type { ReactNode } from "react";
import { Alert, Button } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import layout from "./SectionLayout.module.css";
import styles from "./CollectionEditor.module.css";
import type { RowState } from "./useCollectionEditor";

/** Блок одной записи: заголовок, удаление, необязательное перемещение и ошибка всей строки. */
export function CollectionRow({
  row,
  title,
  removeLabel = `Удалить: ${title}`,
  moveLabels,
  children,
}: {
  row: RowState;
  title: string;
  removeLabel?: string;
  moveLabels?: { up: string; down: string };
  children: ReactNode;
}) {
  const movable = moveLabels && (row.canMoveUp || row.canMoveDown);

  return (
    <fieldset
      className={styles.row}
      aria-labelledby={row.titleId}
      aria-describedby={row.messages.length ? row.errorId : undefined}
    >
      <legend className={styles.legend}>
        <span id={row.titleId}>{title}</span>
        <Button
          danger
          type="text"
          icon={<DeleteOutlined />}
          disabled={row.disabled}
          aria-label={removeLabel}
          onClick={row.onRemove}
        />
      </legend>
      {row.messages.length > 0 && (
        <div id={row.errorId} tabIndex={-1}>
          <Alert type="error" showIcon title={row.messages.join(" ")} />
        </div>
      )}
      {movable && (
        <div className={styles.rowActions}>
          <Button
            id={row.moveUpId}
            disabled={row.disabled || !row.canMoveUp}
            aria-label={moveLabels.up}
            onClick={row.onMoveUp}
          >
            Выше
          </Button>
          <Button
            id={row.moveDownId}
            disabled={row.disabled || !row.canMoveDown}
            aria-label={moveLabels.down}
            onClick={row.onMoveDown}
          >
            Ниже
          </Button>
        </div>
      )}
      <div className={layout.formGrid}>{children}</div>
    </fieldset>
  );
}
