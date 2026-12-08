const FLAME =
  "M104 14C118 52 156 84 156 126C156 156 132 180 100 180C68 180 44 156 44 124C44 98 58 80 72 64C76 80 84 90 92 92C100 70 98 40 104 14ZM100 112C108 126 122 134 122 150C122 160 112 167 100 167C88 167 78 160 78 150C78 134 92 126 100 112Z"

export function Flame({ size = 16 }) {
  return (
    <svg aria-hidden="true" height={size} viewBox="40 10 130 175" width={size}>
      <path d={FLAME} fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}

export default function BrandMark() {
  return (
    <div className="brand-l">
      <span className="mark"><Flame size={20} /></span>
      Ember
    </div>
  )
}
