type Props = {
  path: string // on a 24 x 24 grid (lib/sportIcons)
  size: number
}

// A line icon from its path, in the colour of the text around it
export default function LineIcon({ path, size }: Props) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}
