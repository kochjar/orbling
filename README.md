<br />

<h1 align="center">orbling</h1>

<p align="center">
  <strong>Animated avatars for AI chat, for React.</strong>
  <br />
  Each one shows what your assistant is doing, from thinking to asking a question.
</p>

<p align="center">
  <a href="https://orbling.vercel.app"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/add-with-claude-dark.png" /><img src="docs/add-with-claude-light.png" width="196" alt="Add with Claude" /></picture></a>&nbsp;&nbsp;<a href="https://orbling.vercel.app"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/add-with-codex-dark.png" /><img src="docs/add-with-codex-light.png" width="196" alt="Add with Codex" /></picture></a>
</p>

<p align="center">
  <a href="https://orbling.vercel.app"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/orblings-moving-dark.webp" /><img src="docs/orblings-moving-light.webp" width="1000" alt="Five orblings moving" /></picture></a>
</p>

<p align="center">
  <a href="https://orbling.vercel.app"><strong>See them all on the website</strong></a>
</p>

<br />

<h3 align="center">Install</h3>

```bash
npx shadcn@latest add https://orbling.vercel.app/r/orbling.json
```

```tsx
import { Orbling } from "@/components/orbling";

<Orbling kind="clay" mood="thinking" />
```

<br />

<h3 align="center">Moods</h3>

<p align="center">Change <code>mood</code> to match what your assistant is doing.</p>

<table align="center">
  <tr>
    <td align="center" width="210">
      <picture><source media="(prefers-color-scheme: dark)" srcset="docs/mood-thinking-dark.webp" /><img src="docs/mood-thinking-light.webp" width="170" alt="Thinking" /></picture>
      <br />
      <code>thinking</code>
      <br />
      <sub>Working out an answer</sub>
      <br /><br />
    </td>
    <td align="center" width="210">
      <picture><source media="(prefers-color-scheme: dark)" srcset="docs/mood-working-dark.webp" /><img src="docs/mood-working-light.webp" width="170" alt="Working" /></picture>
      <br />
      <code>working</code>
      <br />
      <sub>Running a task</sub>
      <br /><br />
    </td>
    <td align="center" width="210">
      <picture><source media="(prefers-color-scheme: dark)" srcset="docs/mood-typing-dark.webp" /><img src="docs/mood-typing-light.webp" width="170" alt="Typing" /></picture>
      <br />
      <code>typing</code>
      <br />
      <sub>Writing the reply</sub>
      <br /><br />
    </td>
    <td align="center" width="210">
      <picture><source media="(prefers-color-scheme: dark)" srcset="docs/mood-asking-dark.webp" /><img src="docs/mood-asking-light.webp" width="170" alt="Asking" /></picture>
      <br />
      <code>asking</code>
      <br />
      <sub>Asking a question</sub>
      <br /><br />
    </td>
  </tr>
</table>

<p align="center"><a href="https://orbling.vercel.app/#moods">See all fifteen moods</a></p>

<br />

<h3 align="center">Props</h3>

<div align="center">

| Prop | Default | |
| :-- | :-- | :-- |
| `kind` | `"clay"` | Which orbling, [see the website](https://orbling.vercel.app/#orblings) |
| `mood` | `"idle"` | What it is doing |
| `shape` | `"round"` | `"round"`, `"cube"` or `"pyramid"` |
| `size` | `72` | Size in pixels |
| `hue` | `0` | Color, from `0` to `360` |
| `saturation` | `1` | Color strength, from `0` to `1.4` |
| `theme` | `"auto"` | `"auto"`, `"light"` or `"dark"` |
| `label` | | Text for screen readers |

</div>

<br />

<h3 align="center">License</h3>

<p align="center">
  Free to use, also in products you charge for. You can't resell orbling itself.
  <br />
  <a href="LICENSE">Read the license</a>
</p>

<br />

<p align="center">
  <sub>Made by <a href="https://www.tables.so">Tables</a>. Glow uses <a href="https://shaders.paper.design">Paper Shaders</a>.</sub>
</p>
