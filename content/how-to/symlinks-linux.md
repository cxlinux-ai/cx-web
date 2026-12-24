---
title: "How to Create a Symbolic Link in Linux (ln -s)"
description: "Create, check, replace and remove symbolic links in Linux with ln -s, swap a release link safely, find broken links, and learn hard vs soft links."
h1: "How to Create and Manage Symbolic Links in Linux"
primary: "symbolic link in linux"
cluster: "Files & directories"
cxPrompt: "link /opt/app/current to the new release"
related: "copy-files-linux, find-files-linux, delete-file-linux, linux-commands-cheat-sheet, chown-change-owner-linux"
updated: 2026-12-23
---

Create a symbolic link with `ln -s`, giving the target first and the link name second:

```bash
ln -s /opt/app/releases/2026-12-23 /opt/app/current
ls -l /opt/app/current
```

`ls -l` shows the link and where it points: `current -> /opt/app/releases/2026-12-23`.

<!-- cx -->

## Create links

| Task | Command |
|---|---|
| Link to a file | `ln -s /etc/nginx/sites-available/site /etc/nginx/sites-enabled/site` |
| Link to a directory | `ln -s /srv/data ~/data` |
| Put a program on your PATH | `sudo ln -s /opt/tool/bin/tool /usr/local/bin/tool` |
| Link with the same name in the current folder | `ln -s /var/log/nginx` |

Order matters: `ln -s TARGET LINK`. The target doesn't have to exist; `ln` creates the link anyway, and it stays broken until the target appears.

## Absolute vs relative targets

A relative target is resolved from the directory the link lives in, not from where you ran `ln`:

```bash
cd /opt/app
ln -s releases/2026-12-23 current
```

This link keeps working if you move or copy the whole `/opt/app` tree. An absolute target (`/opt/app/releases/2026-12-23`) keeps working if you move the link itself. A common mistake is `ln -s ../file /tmp/link` written from your home directory: the `../` is resolved from `/tmp`, so the link is broken.

## Check where a link points

| Command | Shows |
|---|---|
| `ls -l link` | The link and its stored target |
| `readlink link` | The stored target only |
| `readlink -f link` | The final, fully resolved absolute path |
| `stat link` | Link details, including that it's a symbolic link |

## Replace a link

To point an existing link at a new target, use `-f` (replace) and `-n`:

```bash
ln -sfn /opt/app/releases/2026-12-24 /opt/app/current
```

`-n` matters for links to directories. Without it, `ln` follows `current` into the old release directory and creates the new link inside it, leaving `current` unchanged.

For deploys where nothing may ever see a missing link, create a new link and rename it over the old one, which is a single atomic step:

```bash
ln -sT /opt/app/releases/2026-12-24 /opt/app/current.new &&
  mv -T /opt/app/current.new /opt/app/current
```

`-T` on both commands stops them following an existing link into a directory: if a failed deploy left `current.new` behind, `ln` refuses and `&&` stops the switch, so remove the leftover with `rm /opt/app/current.new` and run it again. `-T` also stops `mv` from moving the new link into the directory that `current` points to.

## Hard links vs symbolic links

| | Symbolic link | Hard link |
|---|---|---|
| Created with | `ln -s target link` | `ln target link` |
| Points to | A path | The same file data (inode) |
| Works for directories | Yes | No |
| Crosses filesystems | Yes | No |
| If the target is deleted | The link breaks | The data stays until the last link is removed |
| `ls -l` shows | `link -> target` | A normal file with a link count above 1 |

## Find and remove broken links

List links whose target no longer exists:

```bash
find /opt/app -xtype l
```

When the list is right, delete them:

```bash
find /opt/app -xtype l -delete
```

To remove a single link, use `rm current` or `unlink current`. Never add a trailing slash: `rm -r current/` follows the link and can delete the files inside the target directory.

## Common errors

**"ln: failed to create symbolic link 'current': File exists".** A file or link already has that name. Use `ln -sfn` to replace a link, or move a real file out of the way first.

**"No such file or directory" when opening the link.** The link is broken, often a relative target resolved from the wrong place. Check with `readlink link` and recreate it.

**"Too many levels of symbolic links".** The link points to itself, directly or through other links. Inspect the chain with `ls -l` and fix the target.

**"ln: failed to create symbolic link: Permission denied".** You can't write to the directory where the link goes. Use `sudo` for paths like `/usr/local/bin`.

## Frequently asked questions

### Does deleting a symbolic link delete the file?

No. `rm link` removes only the link. The target file or directory is untouched.

### Do symbolic links have their own permissions?

On Linux a symlink always shows `lrwxrwxrwx`, and those bits are ignored. Access is decided by the target's permissions, and `chmod link` changes the target.

### Can a symbolic link point to another drive?

Yes. Symbolic links store a path, so they can point anywhere, including another filesystem. Hard links can't.
