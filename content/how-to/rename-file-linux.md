---
title: "How to Rename a File in Linux (mv and rename)"
description: "Rename files and directories in Linux with mv, avoid overwriting with -i and -n, and batch-rename many files with a bash loop or the rename command."
h1: "How to Rename Files and Directories in Linux"
primary: "linux change file name"
cluster: "Files & directories"
cxPrompt: "rename notes.txt to notes-2026.txt"
related: "copy-files-linux, delete-file-linux, bash-scripting-linux, linux-commands-cheat-sheet, move-files-linux, create-directory-linux"
updated: 2026-12-23
---

Linux has no separate rename command for single files: you rename by moving the file to a new name with `mv`:

```bash
mv notes.txt notes-2026.txt
mv -i notes.txt notes-2026.txt
```

`-i` asks before replacing a file that already has the new name. Without it, `mv` overwrites silently.

<!-- cx -->

## mv options

| Command | Effect |
|---|---|
| `mv old.txt new.txt` | Rename, replacing `new.txt` if it exists |
| `mv -i old.txt new.txt` | Ask before replacing |
| `mv -n old.txt new.txt` | Never replace an existing file |
| `mv -v old.txt new.txt` | Print what was renamed |
| `mv old.txt ../archive/new.txt` | Move and rename in one step |
| `sudo mv /etc/app/a.conf /etc/app/b.conf` | Rename a file owned by root |

On the same filesystem a rename is instant and keeps the file's permissions, owner and timestamps. Across filesystems `mv` copies the file and then deletes the original.

## Rename a directory

```bash
mv old-project new-project
```

If `new-project` already exists as a directory, `mv` moves `old-project` inside it as `new-project/old-project`. Check first with `ls -d new-project`, or use `-T`, which treats the destination as a name rather than a folder to move into:

```bash
mv -T old-project new-project
```

With `-T`, `mv` refuses if `new-project` is a directory that isn't empty.

## Batch rename with a bash loop

To change every `.jpeg` to `.jpg`, print the commands first by putting `echo` in front of `mv`:

```bash
for f in *.jpeg; do echo mv -nT -- "$f" "${f%.jpeg}.jpg"; done
```

Read the output. When every line is right, run it without `echo`:

```bash
for f in *.jpeg; do mv -nT -- "$f" "${f%.jpeg}.jpg"; done
```

`${f%.jpeg}` is the name with `.jpeg` removed from the end. The quotes keep names with spaces intact, `-n` stops two files from landing on the same name, and `-T` stops a file being moved into a directory that happens to have the new name. See [bash scripting](/how-to/bash-scripting-linux) for more loops.

## Batch rename with the rename command

The Perl `rename` utility applies a substitution to every file name. Install it on Ubuntu or Debian:

```bash
sudo apt install rename
```

`-n` shows what would change without renaming anything:

```bash
rename -n 's/\.jpeg$/.jpg/' *.jpeg
```

If the preview is right, run it again without `-n`:

```bash
rename 's/\.jpeg$/.jpg/' *.jpeg
```

| Goal | Preview command |
|---|---|
| Spaces to underscores | `rename -n 's/ /_/g' *` |
| Lowercase all names | `rename -n 'y/A-Z/a-z/' *` |
| Add a prefix | `rename -n 's/^/2026-/' *.pdf` |
| Remove a word | `rename -n 's/-draft//' *` |

Other distributions ship a different `rename` from util-linux with simpler `rename old new files` syntax. On Debian and Ubuntu that one is available as `rename.ul`.

## Common errors

**"mv: cannot stat 'notes.txt': No such file or directory".** The name or path is wrong, often a capital letter or a hidden space. Run `ls` and use Tab completion.

**"mv: cannot move 'a' to 'b': Permission denied".** Renaming needs write permission on the directory. Use `sudo` for system files.

**"rename: command not found".** The `rename` package isn't installed: `sudo apt install rename`.

**Files ended up inside a folder instead of renamed.** The destination was an existing directory. Move them back and use `mv -T` or a different name.

## Frequently asked questions

### How do I change only the case of a file name?

`mv readme.md README.md` works directly on Linux filesystems such as ext4, because names that differ only in case are different names.

### How do I rename a file that starts with a dash?

Put `--` before the names: `mv -- -old.txt new.txt`. Everything after `--` is treated as a file name.

### Does renaming a file change its contents or permissions?

No. A rename on the same filesystem only changes the directory entry. The data, owner, permissions and modification time stay the same.
