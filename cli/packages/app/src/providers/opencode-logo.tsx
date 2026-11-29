export function OpenCodeLogo(props: { class?: string }) {
  return (
    <svg
      data-component="mr-code-logo"
      aria-hidden="true"
      class={props.class}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="0.5" y="0.5" width="15" height="15" rx="3" fill="currentColor" opacity="0.12" />
      <path d="M3 12V4h2.1l2.9 4.2L10.9 4H13v8h-2V7.1L8 11.4 5 7.1V12H3Z" fill="currentColor" />
    </svg>
  )
}
