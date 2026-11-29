import { type ComponentProps } from "solid-js"

const GradientMark = (props: { class?: string; viewBox?: string; ref?: ComponentProps<"svg">["ref"] }) => (
  <svg
    ref={props.ref}\n    data-component="mr-code-logo"
    classList={{ [props.class ?? ""]: !!props.class }}
    viewBox={props.viewBox ?? "0 0 512 512"}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="mr-code-logo-blue" x1="105" y1="65" x2="410" y2="440" gradientUnits="userSpaceOnUse">
        <stop stop-color="#28BCEB" />
        <stop offset=".48" stop-color="#287CEB" />
        <stop offset="1" stop-color="#672ACB" />
      </linearGradient>
      <linearGradient id="mr-code-logo-violet" x1="200" y1="80" x2="350" y2="400" gradientUnits="userSpaceOnUse">
        <stop stop-color="#32B8ED" />
        <stop offset=".52" stop-color="#4D5CEB" />
        <stop offset="1" stop-color="#6725C8" />
      </linearGradient>
    </defs>
    <path fill="url(#mr-code-logo-blue)" d="M205 112 128 190V321L205 399V337L171 303V208L205 174Z" />
    <path fill="url(#mr-code-logo-blue)" d="M307 112H384V399H326V170H307Z" />
    <path fill="url(#mr-code-logo-violet)" d="M224 177 256 209 291 174 326 209 256 279 189 212Z" />
    <path fill="url(#mr-code-logo-violet)" d="M224 284 256 316 326 246V315L256 385 224 353Z" />
    <path fill="url(#mr-code-logo-blue)" d="M256 25 228 116H262L244 191 309 99H273V25Z" />
  </svg>
)

export const Mark = (props: { class?: string }) => <GradientMark class={props.class} />

export const Splash = (props: Pick<ComponentProps<"svg">, "ref" | "class">) => (
  <GradientMark ref={props.ref} class={props.class} />
)

export const Logo = (props: { class?: string }) => <GradientMark class={props.class} />
