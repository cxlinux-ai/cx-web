---
title: "How to Copy Files and Directories in Linux (cp)"
description: "Copy files and folders in Linux with cp: -r for directories, -a to keep permissions, -i and -n to avoid overwrites, and how cp and rsync treat slashes."
h1: "How to Copy Files and Directories in Linux"
primary: "command copy linux"
cluster: "Files & directories"
cxPrompt: "copy the configs folder to /backup"
related: "transfer-files-scp-rsync, rename-file-linux, linux-backups, linux-commands-cheat-sheet, move-files-linux, symlinks-linux"
updated: 2026-12-23
---

Copy a file with `cp`, and a whole directory with `cp -a`, which also keeps permissions and timestamps:

```bash
cp report.pdf /backup/
sudo cp -a configs /backup/
```

`cp` replaces existing files at the destination without asking. Add `-i` to be asked, or `-n` to never overwrite.

<!-- cx -->

## cp options

| Flag | Meaning |
|---|---|
| `-r` | Copy directories and everything inside them |
| `-a` | Archive: recursive, and keep permissions, ownership, timestamps and symlinks |
| `-p` | Keep permissions, ownership and timestamps (files) |
| `-i` | Ask before overwriting |
| `-n` | Never overwrite an existing file |
| `-u` | Copy only when the source is newer or the destination is missing |
| `-v` | Print each file as it's copied |
| `-t DIR` | Name the destination directory first: `cp -t /backup a b c` |

Ownership is only kept when you run `cp -a` or `cp -p` as root. As a normal user, the copies belong to you.

## Common copy tasks

| Task | Command |
|---|---|
| Copy and rename | `cp notes.txt notes-backup.txt` |
| Copy several files to a folder | `cp a.txt b.txt c.txt /backup/` |
| Copy all files of a type | `cp *.log /backup/logs/` |
| Copy a folder | `cp -r site /var/www/` |
| Copy a folder and keep everything | `sudo cp -a /etc/nginx /backup/` |
| Keep a numbered backup of replaced files | `cp --backup=numbered app.conf /etc/app/` |

`--backup=numbered` saves the file it replaces as `app.conf.~1~`, so an overwrite can be undone.

## Where the copy ends up

`cp -r configs /backup/configs` behaves differently depending on whether the destination already exists:

| Situation | Result |
|---|---|
| `/backup/configs` doesn't exist | It's created as a copy of `configs` |
| `/backup/configs` already exists | You get `/backup/configs/configs` |
| You want the contents only | `cp -a configs/. /backup/configs/` |

The `/.` at the end of the source copies what's inside, including hidden files. A trailing slash alone (`configs/`) changes nothing for `cp`.

`rsync` is different: there a trailing slash on the source means "the contents of". See [scp and rsync](/how-to/transfer-files-scp-rsync).

## Large copies and progress

`cp` shows no progress. For big folders, `rsync` works locally too, shows progress and can be run again to resume:

```bash
rsync -ah --progress /data/media/ /backup/media/
```

Check the destination has room first with `df -h /backup`.

## Copy to another server

`cp` only works on the local machine. To copy over SSH, use `scp` or `rsync`:

```bash
rsync -a configs/ deploy@203.0.113.10:/backup/configs/
```

Full examples are in [transferring files with scp and rsync](/how-to/transfer-files-scp-rsync).

## Common errors

**"cp: -r not specified; omitting directory 'configs'".** You're copying a directory. Add `-r` or `-a`.

**"cp: cannot create regular file '/backup/report.pdf': Permission denied".** You can't write to the destination. Use `sudo`, or copy into a directory you own.

**"cp: error writing: No space left on device".** The destination filesystem is full. Check with `df -h`, free space, and copy again.

**A folder ended up nested inside itself.** The destination already existed. Use `source/.` to copy just the contents.

## Frequently asked questions

### What is the difference between cp -r and cp -a?

`cp -r` copies the files, but the copies get new timestamps and default ownership. `cp -a` keeps permissions, ownership, timestamps and symlinks as they are, which is what you want for backups and config folders.

### How do I copy a file without overwriting the existing one?

Use `cp -n source dest` to skip existing files, or `cp -i` to be asked each time.

### How do I copy hidden files?

`cp -a folder/. destination/` includes them. A wildcard like `folder/*` skips names that start with a dot.
