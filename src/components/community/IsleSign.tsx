import MemberAvatar from '../publicTracker/MemberAvatar'

type Props = { name: string; member: { name: string | null; avatar?: string | null } }

// The wooden sign at the foot of an island: whose it is. It gets as wide as the name, up to a point.
export default function IsleSign({ name, member }: Props) {
  return (
    <span className="cream isle-sign">
      <span className="isle-face">
        <MemberAvatar name={member.name} avatar={member.avatar} size="sm" />
      </span>
      <b>{name}</b>
    </span>
  )
}
