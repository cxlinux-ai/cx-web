---
title: "chmod: How to Change File Permissions in Linux"
description: "Change Linux file permissions with chmod: what 644, 755 and 600 mean, how to make a script executable, fix whole folders safely, and why to avoid chmod 777."
h1: "How to Change File Permissions in Linux with chmod"
primary: "chmod linux"
cluster: "Users & permissions"
cxPrompt: "make deploy.sh executable"
related: "chown-change-owner-linux, add-user-to-group-linux, sudo-root-linux, bash-scripting-linux"
updated: 2026-12-24
---

See the current permissions before you change them:

```bash
ls -l deploy.sh
```

Make a script executable for its owner:

```bash
chmod u+x deploy.sh
```

Or set the exact permissions with a number. `644` lets the owner edit the file and everyone else read it:

```bash
chmod 644 notes.txt
```

<!-- cx -->

## Read the permissions

`ls -l` starts each line with something like `-rwxr-x---`. After the first character, which is `d` for a directory and `-` for a file, there are three groups of three:

| Part | Applies to | In this example |
|---|---|---|
| Characters 1 to 3 | Owner (`u`) | Read, write, execute |
| Characters 4 to 6 | Group (`g`) | Read, execute |
| Characters 7 to 9 | Others (`o`) | Nothing |

On a directory, `r` lets you list names, `w` lets you create and delete entries, and `x` lets you enter it and reach files inside. That's why you can delete a file you can't read: deleting depends on the directory.

## What the numbers mean

Add 4 for read, 2 for write and 1 for execute, once each for owner, group and others:

| Mode | Looks like | Typical use |
|---|---|---|
| `600` | `rw-------` | SSH private keys, files with passwords |
| `640` | `rw-r-----` | Config files that a service's group reads |
| `644` | `rw-r--r--` | Ordinary files, web pages |
| `700` | `rwx------` | Private directories such as `~/.ssh` |
| `750` | `rwxr-x---` | Directories shared with one group |
| `755` | `rwxr-xr-x` | Programs, scripts and public directories |

To see a file's mode as a number:

```bash
stat -c '%a %U:%G %n' notes.txt
```

## Change one permission with letters

Letters change one thing and leave the rest alone:

- `chmod u+x file` adds execute for the owner.
- `chmod g+w file` adds write for the group.
- `chmod o-r file` removes read for others.
- `chmod go= file` removes everything for group and others.

## Change a whole folder safely

`chmod -R 755 folder` makes every file inside executable, which you rarely want. Directories need `x` and ordinary files don't, so treat them separately. List what would change first:

```bash
find site -type d ! -perm 755
find site -type f ! -perm 644
```

If those lists look right, apply the change:

```bash
find site -type d -exec chmod 755 {} +
find site -type f -exec chmod 644 {} +
```

This also removes the execute permission from scripts in the folder. To keep it, use a capital `X`, which adds execute only to directories and to files that already have it:

```bash
chmod -R u=rwX,go=rX site
```

Never run a recursive `chmod` on `/`, `/etc`, `/usr` or `/var`. It breaks `sudo`, SSH and other programs that check permissions, and there's no undo.

## Why not chmod 777?

`777` lets every account on the machine change the file, including a web server that has been broken into. When it seems to fix a problem, the real cause is nearly always the wrong owner. Find out which user needs access, then fix the owner with [chown](/how-to/chown-change-owner-linux) or [add the user to a group](/how-to/add-user-to-group-linux).

## Common errors

**"Permission denied" when you run `./script.sh`.** The file isn't executable. Run `chmod u+x script.sh`. If it already is, the drive may be mounted with `noexec`, which `findmnt -T script.sh` shows. You can still run it with `bash script.sh`.

**"Operation not permitted" from chmod.** Only the owner and root can change a file's permissions. Use `sudo` if the file isn't yours.

**"WARNING: UNPROTECTED PRIVATE KEY FILE!" from SSH.** Your key is readable by others. Run `chmod 600 ~/.ssh/id_ed25519`.

**"Permission denied" on a file that looks readable.** A directory above it is blocking you. Check the whole path:

```bash
namei -l /srv/site/index.html
```

## Frequently asked questions

### What does chmod +x do?

It adds the execute permission so you can run the file as a program. `chmod +x file` applies to everyone your umask allows, while `chmod u+x file` applies only to the owner.

### What are the default permissions for new files?

Programs ask for 666 for files and 777 for directories, and your umask takes bits away. With a umask of 022, new files get 644 and new directories get 755. Run `umask` to see yours.

### What does a fourth digit in the mode mean?

It holds the special bits: 4 is setuid, 2 is setgid and 1 is the sticky bit. `/tmp` uses 1777 so that people can only delete their own files there, and 2770 is common for shared group folders.
