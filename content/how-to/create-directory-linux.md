---
title: "How to Create a Directory in Linux (mkdir)"
description: "Create a directory in Linux with mkdir, make nested folders with -p, set the owner and permissions in one step, create many at once, and fix common errors."
h1: "How to Create a Directory in Linux"
primary: "create directory linux"
cluster: "Files & directories"
cxPrompt: "create a projects folder with src and docs inside"
related: "remove-directory-linux, move-files-linux, chmod-file-permissions-linux, copy-files-linux, symlinks-linux"
updated: 2026-12-24
---

Create a directory in the current folder with `mkdir`:

```bash
mkdir projects
```

Create a nested path in one go with `-p`, which also makes any missing parent folders:

```bash
mkdir -p projects/website/images
```

Check the result with `ls -ld projects`.

<!-- cx -->

## mkdir options

| Task | Command |
|---|---|
| Create several directories | `mkdir src docs tests` |
| Create missing parents too | `mkdir -p a/b/c` |
| Show what was created | `mkdir -pv a/b/c` |
| Set permissions at the same time | `mkdir -m 700 private` |
| Use a name with spaces | `mkdir "Meeting notes"` |
| Use a name that starts with a dash | `mkdir -- -drafts` |

`-p` doesn't complain when the directory already exists, which makes it the right choice in scripts.

## Create a folder structure at once

Bash expands the braces into every combination:

```bash
mkdir -p myapp/{src,tests,docs/{images,guides}}
```

See the structure you made:

```bash
find myapp -type d
```

Don't put spaces inside the braces, and don't quote them. Either one stops the expansion and gives you oddly named folders.

## Create a directory named after today's date

This is useful for backups and logs. `%F` gives the date as `2026-12-24`, which also sorts correctly:

```bash
mkdir "backup-$(date +%F)"
```

## Create a directory in a system location

You need `sudo` for places such as `/srv` and `/opt`. The new directory then belongs to root, so your application may not be able to write to it. `install -d` sets the owner, the group and the permissions in one step:

```bash
sudo install -d -o alice -g alice -m 750 /srv/myapp
ls -ld /srv/myapp
```

Some standard places to use:

| Path | Use it for |
|---|---|
| `/home/alice` | Personal files |
| `/srv` | Data that the server provides, such as sites and shares |
| `/opt` | Software installed outside the package manager |
| `/var/lib/myapp` | Data that a service stores |
| `/tmp` | Short-lived files, deleted automatically |

## Use mkdir in scripts

Stop the script if the directory can't be created, so later commands don't run in the wrong place:

```bash
target="$HOME/exports/$(date +%F)"
mkdir -p -- "$target" && cd -- "$target" || exit 1
```

For a temporary folder, let the system pick a unique name and remove it when the script ends:

```bash
workdir="$(mktemp -d)" || exit 1
trap 'rm -rf -- "$workdir"' EXIT
```

[Bash Scripting Basics](/how-to/bash-scripting-linux) covers `trap` and error handling.

## Common errors

**"File exists".** Something with that name is already there, and it may be a file instead of a directory. `ls -ld name` tells you which. If you only need the directory to exist, use `mkdir -p`.

**"No such file or directory".** A parent folder is missing. Add `-p`, but check the spelling first, because `-p` creates misspelled paths as well.

**"Permission denied".** You can't write to the parent folder. Check it with `ls -ld ..` and use `sudo` only for system locations.

**"No space left on device".** The disk is full, or it has run out of inodes. See [How to Check Disk Space](/how-to/check-disk-space-linux).

**"Read-only file system".** The drive is mounted read-only, sometimes because Linux found errors on it. Look at `sudo dmesg | tail` before you do anything else.

## Frequently asked questions

### How do I create a directory and enter it in one step?

Run `mkdir -p newdir && cd newdir`. To make it a permanent command, add a small function as shown in [How to Create Aliases in Linux](/how-to/bash-aliases-linux).

### What permissions does a new directory get?

Usually 755 or 775, depending on your umask. `mkdir -m 700 private` sets the mode directly. With `-p`, the `-m` mode applies only to the last directory in the path.

### Are directory names case-sensitive in Linux?

Yes. `Projects` and `projects` are two different directories. Lower-case names without spaces are the easiest to type and to use in scripts.
