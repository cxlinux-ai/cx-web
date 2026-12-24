---
title: "Bash Scripting on Linux: A Practical Beginner Guide"
description: "Write a Linux shell script in Bash: shebang, chmod +x, variables and quoting, arguments, if tests, loops, functions, exit codes and a safe log-cleanup example."
h1: "Bash Scripting Basics on Linux"
primary: "linux shell script"
cluster: "Shell & automation"
cxPrompt: "write a script that rotates these logs"
related: "cron-jobs-linux, linux-commands-cheat-sheet, linux-logs-journalctl, find-files-linux, bash-aliases-linux, environment-variables-path-linux"
updated: 2026-12-23
---

A shell script is a text file of commands that starts with a shebang line naming the interpreter. Make it executable, then run it by path.

```bash
printf '#!/usr/bin/env bash\necho "Hello from $(hostname)"\n' > hello.sh
chmod +x hello.sh
./hello.sh
```

<!-- cx -->

## Shebang, permissions and running

The first line, `#!/usr/bin/env bash`, tells the kernel to run the file with Bash. `chmod +x` makes it executable, and `./` runs it from the current directory, which isn't in `PATH`. `bash hello.sh` works without `chmod`. Don't run a Bash script with `sh hello.sh`: on Ubuntu and Debian `sh` is dash, which lacks Bash features such as `[[ ]]`.

## Variables and quoting

```bash
name="web01"
backup_dir="/srv/backups/$name"
today=$(date +%F)
echo "Backing up $name to $backup_dir on $today"
```

No spaces around `=`. Always quote variables as `"$var"`: unquoted, a value with spaces or `*` is split into words or expanded as a filename pattern. Single quotes keep text literal: `'$name'` prints `$name`.

## Arguments

| Variable | Meaning |
|---|---|
| `$0` | The script's name |
| `$1`, `$2` ... | First, second ... argument |
| `$@` | All arguments; use it as `"$@"` |
| `$#` | Number of arguments |
| `$?` | Exit code of the last command |

## Tests with if and [[ ]]

```bash
if [[ -f /etc/os-release ]]; then
  echo "File exists"
elif [[ -z "$1" ]]; then
  echo "No argument given"
else
  echo "Something else"
fi
```

| Test | True when |
|---|---|
| `-f path` / `-d path` | It's a regular file / a directory |
| `-z "$s"` / `-n "$s"` | The string is empty / not empty |
| `"$a" == "$b"` | Strings are equal |
| `$x -eq 5`, `-lt`, `-gt` | Numeric comparisons |

## Loops

```bash
for host in web01 web02 db01; do
  echo "Checking $host"
done
```

Read a file line by line, keeping spaces and backslashes intact:

```bash
while IFS= read -r line; do
  echo "Line: $line"
done < servers.txt
```

## Functions and exit codes

```bash
log() {
  local msg=$1
  echo "$(date +%T) $msg"
}

if grep -q nginx /etc/passwd; then
  log "nginx user exists"
fi
```

Every command returns an exit code: 0 means success, anything else is failure. `if` tests it directly and `$?` holds it. End a script with `exit 0` or `exit 1` so callers such as cron can tell whether it worked.

## set -euo pipefail

Put this under the shebang to stop on errors instead of continuing blindly:

- `-e` exits when a command fails.
- `-u` treats an unset variable as an error.
- `-o pipefail` makes a pipeline fail if any part of it fails.

The caveat: `-e` is skipped inside `if` conditions and `&&` chains, and a command that legitimately returns non-zero, such as `grep` finding nothing, will end the script. Put those commands in an `if`.

## A complete example: clean up old logs

This script lists `.log` files older than N days and deletes them only with `--delete`:

```bash
#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: $0 DIR DAYS [--delete]" >&2
  exit 2
}

[[ $# -ge 2 && $# -le 3 ]] || usage
dir=$1
days=$2
mode=${3:-}

[[ -d "$dir" ]] || { echo "Not a directory: $dir" >&2; exit 1; }
[[ "$dir" == /* ]] || dir="./$dir"   # a name like "-delete" must not reach find as an option
[[ "$days" =~ ^[0-9]+$ ]] || { echo "DAYS must be a whole number" >&2; exit 1; }

if [[ "$mode" == "--delete" ]]; then
  find "$dir" -type f -name '*.log' -mtime +"$days" -print -delete
elif [[ -z "$mode" ]]; then
  echo "Preview only. Add --delete to remove these files:"
  find "$dir" -type f -name '*.log' -mtime +"$days" -print
else
  usage
fi
```

Make it executable and run the preview:

```bash
chmod +x clean-logs.sh
./clean-logs.sh /var/log/myapp 14
```

Read the list. Only when it shows exactly the files you want gone, run the deletion:

```bash
sudo ./clean-logs.sh /var/log/myapp 14 --delete
```

To schedule it, use full paths in cron; see [Cron jobs on Linux](/how-to/cron-jobs-linux).

## Check scripts with shellcheck

`shellcheck` flags missing quotes and common bugs:

```bash
sudo apt install -y shellcheck
shellcheck clean-logs.sh
```

## Common errors

**"Permission denied".** The file isn't executable. Run `chmod +x script.sh`, or start it with `bash script.sh`.

**"/bin/bash^M: bad interpreter".** The file has Windows line endings. Convert it with `sed -i 's/\r$//' script.sh`.

**"unbound variable".** `set -u` caught a variable that was never set, often a missing argument. Use `${1:-}` for optional values.

**"[[: not found".** The script ran under `sh` (dash). Run it with `bash` or as `./script.sh` with a Bash shebang.

## Frequently asked questions

### Should I use #!/bin/bash or #!/usr/bin/env bash?

Both work on Ubuntu and Debian. `#!/usr/bin/env bash` finds Bash through `PATH`, which helps on systems that install it elsewhere.

### What's the difference between $@ and $*?

Quoted, `"$@"` keeps each argument separate, even ones with spaces, while `"$*"` joins them into one string. Use `"$@"` to pass arguments on.

### When should I use Python instead of Bash?

When it needs complex data structures, JSON parsing or grows past a few hundred lines. Bash is best for gluing commands together.
