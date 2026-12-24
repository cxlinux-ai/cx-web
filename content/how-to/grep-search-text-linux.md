---
title: "How to Search Text in Files with grep in Linux"
description: "Search inside files on Linux with grep: recursive search, ignore case, whole words, line numbers, context lines, file filters, regex, and ripgrep."
h1: "How to Search Text in Files with grep"
primary: "find in file linux"
cluster: "Search & text"
cxPrompt: "find which files mention timeout"
related: "find-files-linux, view-file-linux, linux-logs-journalctl, linux-commands-cheat-sheet, count-lines-words-linux"
updated: 2026-12-23
---

Search every file under a directory for a word, with line numbers, or list only the files that contain it:

```bash
grep -rn "timeout" /etc/nginx/
grep -rli "timeout" /etc
```

grep prints each matching line with its file name. Use `sudo` for files your user can't read.

<!-- cx -->

## The options you'll use most

| Option | Effect |
|---|---|
| `-r` | Search directories recursively |
| `-R` | Recursive, and follow every symbolic link |
| `-i` | Ignore case |
| `-n` | Show line numbers |
| `-l` | Print only the names of matching files |
| `-L` | Print only the names of files without a match |
| `-w` | Match whole words only (`port` but not `export`) |
| `-v` | Show lines that do **not** match |
| `-c` | Count matching lines per file |
| `-o` | Print only the matched part |
| `-E` | Extended regex: `\|`, `+`, `?` and `()` without backslashes |
| `-F` | Treat the pattern as a literal string |
| `-s` | Hide "No such file" and "Permission denied" messages |

Options combine: `grep -rinw "timeout" /etc` is recursive, case-insensitive, numbered and whole-word.

## Search only some files

Filter by file name while searching recursively. Quote the patterns so the shell leaves them alone:

```bash
grep -rn "timeout" /etc --include="*.conf"
grep -rn "TODO" . --exclude="*.min.js" --exclude-dir=node_modules
```

`--include` and `--exclude` can be repeated. `--exclude-dir` skips whole directories, which speeds up searches in code projects.

## Show lines around each match

| Option | Shows |
|---|---|
| `-A 3` | 3 lines after each match |
| `-B 2` | 2 lines before each match |
| `-C 2` | 2 lines before and after |

```bash
grep -n -C 2 "server_name" /etc/nginx/sites-available/default
```

## Patterns and regular expressions

```bash
grep -E "error|warn|fail" app.log
sudo grep -F "192.168.1.10" /var/log/nginx/access.log
grep -v -E "^\s*(#|$)" /etc/ssh/sshd_config
```

The first matches any of three words. The second searches for the address literally; without `-F` each dot would match any character. The third hides comments and blank lines, which is the quickest way to see a config file's active settings.

| Pattern | Matches |
|---|---|
| `^Port` | Lines starting with `Port` |
| `;$` | Lines ending with `;` |
| `fail.*root` | `fail`, then later `root`, on one line |
| `[0-9]+` (with `-E`) | One or more digits |

## grep in pipes

grep filters the output of any command:

```bash
ps aux | grep -i nginx
journalctl -u ssh | grep -i "failed password"
sudo ss -ltnp | grep ":443"
```

For system logs, journalctl has its own filters; see [journalctl](/how-to/linux-logs-journalctl).

## ripgrep: a faster alternative

ripgrep (`rg`) searches recursively by default, skips files listed in `.gitignore`, hidden files and binaries, and is usually much faster on large trees:

```bash
sudo apt install ripgrep
rg "timeout" /etc/nginx
rg -i -l "timeout" .
rg "timeout" -g "*.conf"
```

It's in the repositories of Ubuntu 24.04 and Debian 12 and 13. Most grep options such as `-i`, `-n`, `-l`, `-w` and `-C` work the same way.

## Common errors

**"Is a directory".** You gave grep a directory without `-r`. Add `-r` to search inside it.

**"binary file matches".** The match is in a file grep treats as binary, so it won't print the line. Add `-a` to search it as text, or `-I` to skip binary files.

**"Permission denied".** Your user can't read some files. Run the search with `sudo`, or add `-s` to hide the messages.

## Frequently asked questions

### How do I search all files in a directory for a string?

`grep -rn "string" /path/to/dir`. Add `-i` to ignore case or `-l` to list just the file names.

### What is the difference between grep -r and grep -R?

Both search recursively. `-r` follows symbolic links only when they are named on the command line; `-R` follows every symbolic link it finds.

### How do I find files by name rather than content?

Use `find /path -name "*.conf"` instead. See [finding files](/how-to/find-files-linux).
