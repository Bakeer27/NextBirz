# nextbirz

> Configurable Next.js Project Architecture & Code-Generation CLI.

## Installation

```bash
npm install -g nextbirz
# or run without global installation
npx nextbirz --help
```

## Commands

```bash
# Create a new project
nextbirz init my-app

# Stack-aware Day-2 code generation (reads nextbirz.config.ts)
nextbirz generate module users
nextbirz generate component UserCard --client
nextbirz generate hook useUsers
nextbirz generate service UserService
nextbirz generate schema UserSchema
nextbirz generate page dashboard
nextbirz generate api users
nextbirz generate test UserService

# Configuration, architecture & diagnostics
nextbirz config list
nextbirz config validate
nextbirz architecture list
nextbirz architecture info feature-based
nextbirz architecture create my-layout
nextbirz architecture validate .nextbirz/architectures/my-layout.architecture.json
nextbirz doctor
nextbirz update
nextbirz info
```

## Documentation

https://github.com/Bakeer27/NextBirz#readme

## License

MIT
