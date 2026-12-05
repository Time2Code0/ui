# time2code/ui

React components for production apps and the marketing sites that sell them. UI components, charts, marketing components, hooks, particles and blocks, built with [Base UI](https://base-ui.com) and [Tailwind CSS v4](https://tailwindcss.com) and published as a [shadcn registry](https://ui.shadcn.com/docs/registry). Copy what you need. **The code is yours.**

![Components from time2code/ui: inputs, badges, stat cards, buttons, switches and a select](.github/hero.png)

## Documentation

Visit https://ui-time2code.vercel.app/docs to view the documentation.

## Contributing

Bug reports, feature ideas and documentation fixes are welcome. [Open an issue](https://github.com/Time2Code0/ui/issues) or a pull request.

To run the docs site locally, you need Node.js 22.18 or later and pnpm:

```bash
pnpm install
pnpm build:registry
pnpm dev
```

The site lives in [`site/`](./site), the [`time2code` CLI](./cli/README.md) in [`cli/`](./cli) and the agent skills in [`skills/`](./skills).

## License

Licensed under the [MIT license](./LICENSE.md).

Parts of the project come from other work and keep their own terms:

- Many UI components and particles are adapted from [coss ui](https://github.com/cosscom/ui) (MIT).
- Many charts are adapted from [bklit-ui](https://github.com/bklit/bklit-ui) (MIT).
- The chart pattern primitives are vendored from `@visx/pattern` ([MIT](./site/src/registry/charts/chart-patterns/patterns/LICENSE-visx-pattern)).
- The Redaction 35 font by MCKL is licensed under the [SIL Open Font License 1.1](https://openfontlicense.org).
