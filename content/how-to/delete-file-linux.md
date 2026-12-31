---
title: "How to Delete a File in Linux (rm Command Examples)"
description: "Delete files in Linux with rm: confirm with -i, preview wildcards first, remove names with spaces or a leading dash, and bulk-delete safely with find."
h1: "How to Delete a File in Linux"
primary: "linux remove file"
cluster: "Files & directories"
cxPrompt: "delete report.tmp"
related: "remove-directory-linux, find-files-linux, linux-backups, linux-commands-cheat-sheet, rename-file-linux"
updated: 2026-12-23
---

Check the file first, then delete it with `rm`. Adding `-i` makes `rm` ask before it deletes:

```bash
ls -l report.tmp
```

```bash
rm -i report.tmp
```

Without `-i`, `rm report.tmp` deletes immediately. Nothing goes to a trash folder, so there's no undo.

<!-- cx -->

## rm options

| Command | Effect |
|---|---|
| `rm file.txt` | Delete one file |
| `rm a.txt b.txt c.txt` | Delete several files |
| `rm -i file.txt` | Ask before each file |
| `rm -v file.txt` | Print each file as it's removed |
| `rm -f file.txt` | Never ask, and no error if it doesn't exist |
| `sudo rm /etc/app/old.conf` | Delete a file owned by root |

If a file is read-only, `rm` asks "remove write-protected regular file?". `-f` skips that question, so use it only when you've already checked.

## Delete with wildcards: preview first

A wildcard can match more than you expect. List what it matches:

```bash
ls *.tmp
```

When the list is right, delete with the same pattern:

```bash
rm *.tmp
```

Add one stray space and `rm * .tmp` becomes "delete everything here, then a file called `.tmp`". Wildcards also skip hidden files (names starting with `.`).

## Names with spaces or a leading dash

| File name | Command |
|---|---|
| `my report.txt` | `rm "my report.txt"` |
| `-draft.txt` | `rm -- -draft.txt` or `rm ./-draft.txt` |
| Strange characters | Type the start of the name and press Tab |

`--` tells `rm` that everything after it is a file name, not an option.

## Delete files in bulk with find

To delete by age or type across many folders, run the `find` command without `-delete` first and read the list:

```bash
find /var/tmp/myapp -type f -name '*.tmp' -mtime +7
```

Then add `-delete` as the last argument:

```bash
find /var/tmp/myapp -type f -name '*.tmp' -mtime +7 -delete
```

`-mtime +7` means last modified more than seven days ago. Keep `-delete` at the end: `find` reads its arguments in order, so `-delete` placed before `-name` deletes every file it visits. `find` also avoids the "Argument list too long" error you get from `rm` with very large wildcards. More patterns are in [find files](/how-to/find-files-linux).

## Securely erasing a file

Confirm it is the right file before overwriting it:

```bash
ls -l secret.txt
```

```bash
shred -u secret.txt
```

`shred` overwrites the file before deleting it, but it can't guarantee the old data is gone on SSDs (they write to new blocks), on copy-on-write filesystems such as Btrfs, or where snapshots and backups hold copies. For sensitive data, full-disk encryption is the reliable protection.

## Common errors

**"rm: cannot remove 'logs': Is a directory".** `rm` alone deletes files only. Use `rm -r logs`; see [removing directories](/how-to/remove-directory-linux).

**"rm: cannot remove 'file': Permission denied".** Deleting needs write permission on the directory that holds the file. Use `sudo` for system files, or check with `ls -ld .`.

**"rm: cannot remove 'file': Operation not permitted" even with sudo.** The file is probably immutable. Check with `lsattr file`; if you see an `i`, run `sudo chattr -i file` first.

**"rm: invalid option -- 'x'".** The file name starts with `-`. Use `rm -- -name` or `rm ./-name`.

## Frequently asked questions

### Can I recover a file deleted with rm?

Not reliably. Restore it from a backup; see [Linux backups](/how-to/linux-backups). If you need a safety net, `sudo apt install trash-cli` gives you `trash-put`, which moves files to a trash folder instead.

### Why didn't deleting a big file free any disk space?

A running process still has it open, so the space is released only when that process closes it. `sudo lsof +L1` lists deleted files that are still open; restart the process that holds one.

### What is the difference between rm and unlink?

`unlink` removes exactly one file and has no options. `rm` handles several files, prompts and recursion.
