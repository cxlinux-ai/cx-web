---
title: "chown: How to Change File Owner in Linux"
description: "Change the owner and group of files in Linux with chown, preview a recursive change first, fix web and Docker folders, and solve Operation not permitted errors."
h1: "How to Change File Owner in Linux with chown"
primary: "chown linux"
cluster: "Users & permissions"
cxPrompt: "give the uploads folder to www-data"
related: "chmod-file-permissions-linux, add-user-to-group-linux, sudo-root-linux, install-docker-linux, symlinks-linux"
updated: 2026-12-24
---

Check who owns the file now:

```bash
ls -l report.csv
```

Then change the owner and the group together, written as `owner:group`:

```bash
sudo chown alice:alice report.csv
```

Changing the owner needs `sudo`, even for your own files.

<!-- cx -->

## chown syntax

| Command | Changes |
|---|---|
| `sudo chown alice file` | Owner only |
| `sudo chown alice:devs file` | Owner and group |
| `sudo chown alice: file` | Owner, and the group to Alice's own login group |
| `sudo chown :devs file` | Group only |
| `sudo chown -R alice:devs folder` | Everything in the folder |
| `sudo chown --reference=old.txt new.txt` | Copies owner and group from another file |

You can change the group of your own files without `sudo`, as long as you belong to the new group: `chgrp devs file`.

## Change a whole folder

A recursive change has no undo, so look at what would change first. This lists everything whose owner or group isn't `alice` yet:

```bash
sudo find /srv/app \( ! -user alice -o ! -group alice \) -ls
```

If the path and the list are right, apply it:

```bash
sudo chown -R alice:alice /srv/app
```

- Type the full path. `sudo chown -R alice .` in the wrong directory changes the wrong files.
- Never run it on `/`, `/etc`, `/usr` or `/var`. Programs such as `sudo` stop working when root no longer owns their files.
- Symbolic links inside the folder are changed themselves, and the files they point to are left alone.

To change only files that belong to one particular user, list them first:

```bash
sudo find /srv/app -user bob -ls
```

Then change those and leave the rest:

```bash
sudo chown -R --from=bob alice /srv/app
```

## Fix ownership for a web server

Nginx and Apache run as `www-data` on Ubuntu and Debian. The site's code doesn't have to belong to that account. It's safer when it doesn't, because a break-in then can't rewrite your site. Give `www-data` only the folders it must write to. Look first:

```bash
ls -ld /var/www/site /var/www/site/uploads
```

Then change the uploads folder:

```bash
sudo chown -R www-data:www-data /var/www/site/uploads
```

## Fix ownership for Docker volumes

Files written by a container often belong to a number, such as `999` or `1000`. Linux stores owners as numbers, and the container's user may have no name on the host. Show the numbers:

```bash
ls -ln ./data
```

Find the user ID that the container runs as, then use the number directly:

```bash
docker exec mycontainer id
```

```bash
sudo chown -R 1000:1000 ./data
```

Replace `1000:1000` with the `uid` and `gid` that `id` prints.

## Fix files that sudo left owned by root

If you ran an editor or a build with `sudo` in your home directory, some files now belong to root. Find them:

```bash
find ~ -user root -ls
```

Take back the ones that should be yours:

```bash
sudo chown "$USER": ~/project/config.json
```

## Common errors

**"changing ownership of 'file': Operation not permitted".** Use `sudo`. If you already did, the file may be on a network share or a FAT or exFAT drive. FAT and exFAT can't store owners, so set them when you [mount the drive](/how-to/mount-drive-linux) with the `uid=` and `gid=` options. The file can also be marked immutable, which `lsattr file` shows as an `i`.

**"invalid user: 'alcie'".** The account doesn't exist on this machine. Check it with `getent passwd alice`.

**Still "Permission denied" after chown.** The owner is right but the mode isn't. See [How to Change File Permissions with chmod](/how-to/chmod-file-permissions-linux).

## Frequently asked questions

### What is the difference between chown and chmod?

`chown` changes who owns a file. `chmod` changes what the owner, the group and everyone else may do with it. Permission problems often need both, starting with the owner.

### Why can't I give my own file to someone else without sudo?

Linux doesn't allow it, because you could dodge disk quotas or leave files that look like someone else's. Only root can change the owner.

### Does chown change permissions too?

It can clear two special ones. When the owner of an executable changes, Linux removes the setuid and setgid bits for safety. The normal read, write and execute permissions stay as they were.
