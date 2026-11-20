import styles from "./CitizenAvatar.module.css";
import { Avatar } from "antd";
import type { Basic } from "../model/schema";
import { initials } from "../model/presentation";

export function CitizenAvatar({
  citizen,
  profile = false,
}: {
  citizen: Pick<Basic, "lastName" | "firstName">;
  profile?: boolean;
}) {
  return (
    <Avatar
      size={profile ? 72 : 36}
      className={`${styles.avatar} ${profile ? styles.profileAvatar : styles.personAvatar}`}
    >
      {initials(citizen)}
    </Avatar>
  );
}
