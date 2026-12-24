---
title: "How to Add a User to a Group in Linux"
description: "Add a user to a group on Linux with usermod -aG or adduser, apply it without surprises, create shared folders for a team, and remove users from groups safely."
h1: "How to Add a User to a Group in Linux"
primary: "add user to group linux"
cluster: "Users & permissions"
cxPrompt: "add alice to the docker group"
related: "add-user-linux, chmod-file-permissions-linux, list-users-linux, sudo-root-linux"
updated: 2026-12-24
---

Add an existing user to an existing group with `usermod -aG`:

```bash
sudo usermod -aG devs alice
```

Check it:

```bash
id alice
```

The user has to log out and back in before the new group works in their session.

<!-- cx -->

## Never forget the -a

`-a` means append. Without it, `usermod -G` **replaces** the user's extra groups with the ones you list. That's how people remove themselves from the `sudo` group by accident.

On Ubuntu and Debian, `adduser` has no such trap, because it can only add:

```bash
sudo adduser alice devs
```

Note the order: the user comes first, then the group.

## Group commands at a glance

| Task | Command |
|---|---|
| Show a user's groups | `id alice` |
| Show a group's members | `getent group devs` |
| Create a group | `sudo groupadd devs` |
| Add a user to several groups | `sudo usermod -aG devs,www-data alice` |
| Remove a user from a group | `sudo gpasswd -d alice devs` |
| Delete a group | `sudo groupdel devs` |

## Make the change take effect

Groups are read at login, so a session that's already open keeps the old list. Compare the two:

```bash
id alice
id
```

The first reads the group database. The second shows what your current session has. If you're Alice and they differ, log out completely and log in again. A `tmux` or `screen` session that was already running keeps the old groups until you restart it.

To try the new group right away in one shell, use:

```bash
newgrp devs
```

Services keep their old groups too. After you add a service account such as `www-data` to a group, restart the service.

## Groups worth knowing

| Group | What members can do |
|---|---|
| `sudo` | Run any command as root |
| `docker` | Control Docker, which is equal to root access |
| `adm` | Read most system logs |
| `systemd-journal` | Read the whole system journal |
| `www-data` | The web server's group, used for site files |

Treat `docker` like `sudo`. Anyone in it can start a container that mounts the host's disk and edit any file.

## Share a folder with a group

Create the group and the folder:

```bash
sudo groupadd devs
sudo mkdir -p /srv/project
```

Give the folder to the group and keep others out:

```bash
sudo chgrp devs /srv/project
sudo chmod 2770 /srv/project
```

The leading `2` is the setgid bit: new files in the folder belong to `devs` instead of the creator's own group. That alone doesn't make new files writable by the group, because that depends on each user's umask. A default ACL settles it:

```bash
sudo apt install acl
sudo setfacl -m g:devs:rwX -d -m g:devs:rwX /srv/project
getfacl /srv/project
```

Read [How to Change File Permissions with chmod](/how-to/chmod-file-permissions-linux) for what the modes mean.

## Remove a user from a group

Look at the current membership first:

```bash
getent group devs
```

Then remove the user:

```bash
sudo gpasswd -d alice devs
```

Sessions that are already open keep the old access. To cut it off at once, end the user's sessions with `sudo loginctl terminate-user alice`, which also closes their programs.

## Common errors

**"usermod: group 'devs' does not exist".** Create it with `sudo groupadd devs`, or check the spelling with `getent group | grep dev`.

**"groupdel: cannot remove the primary group of user 'alice'".** Every user has one primary group, usually with their own name. It goes away when you [delete the user](/how-to/delete-user-linux).

**Still "Permission denied" after joining the group.** Log in again, then check that the group has rights on every folder in the path with `namei -l /srv/project/file`.

## Frequently asked questions

### I removed myself from the sudo group. How do I get back in?

If a root shell or another administrator is available, run `adduser alice sudo` as root. Otherwise boot into recovery mode, or use your cloud provider's rescue console, and run the same command there.

### What is the difference between a primary and a supplementary group?

New files belong to your primary group. Supplementary groups only give you extra access. `id` shows the primary group as `gid` and the full list as `groups`.

### Do I need to reboot after adding a user to a group?

No. The user only needs to log out and back in. On a desktop, log out of the whole session, not just the terminal.
