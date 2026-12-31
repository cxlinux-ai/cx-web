---
title: "How to Zip, Tar and Extract Files in Linux"
description: "Create and extract archives on Linux: tar.gz, tar.xz and tar.zst with tar, zip and unzip for directories, list contents first, and extract elsewhere."
h1: "How to Zip, Tar and Extract Files in Linux"
primary: "linux zip directory"
cluster: "Files & directories"
cxPrompt: "extract backup.tar.gz"
related: "linux-backups, transfer-files-scp-rsync, find-files-linux, linux-commands-cheat-sheet, create-directory-linux"
updated: 2026-12-23
---

Pack a directory into a compressed tarball, or zip it for someone on Windows or macOS:

```bash
tar -czf backup.tar.gz mydir/
zip -r mydir.zip mydir/
```

Extract them with `tar -xzf backup.tar.gz` and `unzip mydir.zip`. Both write into the current directory, so list the contents first.

<!-- cx -->

## tar commands

| Task | Command |
|---|---|
| Create `.tar.gz` | `tar -czf archive.tar.gz dir/` |
| Create `.tar.xz` (smaller, slower) | `tar -cJf archive.tar.xz dir/` |
| Create `.tar.zst` (fast) | `tar --zstd -cf archive.tar.zst dir/` |
| List contents | `tar -tzf archive.tar.gz` |
| Extract here | `tar -xzf archive.tar.gz` |
| Extract into another directory | `tar -xzf archive.tar.gz -C /path/` |
| Extract any format | `tar -xf archive.tar.xz` |

The letters mean: `c` create, `x` extract, `t` list, `z` gzip, `J` xz, `f` the archive file name that follows, `v` print each file. When extracting, GNU tar detects the compression itself, so `tar -xf` works for `.gz`, `.xz` and `.zst` alike. `.tar.zst` needs the `zstd` program: `sudo apt install zstd` if tar reports it missing.

## Look inside before you extract

Extracting overwrites existing files with the same names. List the archive first and check where its paths lead:

```bash
tar -tzf backup.tar.gz | head -n 20
unzip -l site.zip
```

If the paths are what you expect, extract into a new directory so nothing gets overwritten. Without `-p`, `mkdir` fails if `restore` already exists, and `&&` then stops `tar` from running:

```bash
mkdir restore && tar -xzf backup.tar.gz -C restore
```

The `-C` target must already exist. To extract one file, name its path exactly as the listing shows it: `tar -xzf backup.tar.gz mydir/config.yml`. Add `-k` (`--keep-old-files`) to make tar refuse to replace existing files.

## zip and unzip

Neither is always installed on minimal servers:

```bash
sudo apt install zip unzip
```

| Task | Command |
|---|---|
| Zip a directory | `zip -r site.zip site/` |
| Zip but skip a folder | `zip -r site.zip site/ -x "site/node_modules/*"` |
| List contents | `unzip -l site.zip` |
| Extract here | `unzip site.zip` |
| Extract into a directory | `unzip site.zip -d /path/` |
| Never overwrite existing files | `unzip -n site.zip` |

`zip` without `-r` adds only the directory entry, not the files inside. `unzip` asks before replacing a file; `-n` answers "no" to all, while `-o` overwrites without asking, so use it only on a fresh directory.

## Which format to use

| Format | Use it for |
|---|---|
| `.tar.gz` | The default on Linux; every system can read it |
| `.tar.xz` | Smaller downloads and long-term storage |
| `.tar.zst` | Fast compression of large backups |
| `.zip` | Sharing with Windows and macOS users |

tar keeps Linux ownership and permissions; zip does not keep ownership. For server backups, prefer tar. See [backups](/how-to/linux-backups).

## 7z archives

For `.7z` files, install `7zip` on Ubuntu 24.04 or Debian 13. On Debian 12, install `p7zip-full` instead: Debian 12's `7zip` package names its command `7zz`, not `7z`.

```bash
sudo apt install 7zip
```

List the archive with `7z l archive.7z` before extracting it with `7z x archive.7z`.

## Common errors

**"gzip: stdin: not in gzip format".** The file isn't gzip-compressed despite its name. Use `tar -xf`, which detects the format, and check with `file archive.tar.gz`.

**"Cannot open: No such file or directory".** The `-C` target directory doesn't exist. Create it with `mkdir -p` first.

**"zip: command not found".** Install it with `sudo apt install zip unzip`.

**"Removing leading '/' from member names".** A warning, not an error: tar stores absolute paths as relative ones so extraction can't overwrite system files.

## Frequently asked questions

### How do I zip a directory in Linux?

`zip -r name.zip directory/`. Without `-r`, zip adds only the empty directory.

### How do I extract a tar.gz file to a specific folder?

`tar -xzf file.tar.gz -C /target/folder`. The folder must already exist.

### Is tar.gz or zip better?

On Linux, tar.gz keeps permissions and ownership and usually compresses better. Zip is the better choice when the recipient uses Windows or macOS.
