---
title: "How to Check Disk Space in Linux (df and du)"
description: "Check free disk space in Linux with df, find what is using it with du and ncdu, clear logs and package caches safely, and fix No space left on device errors."
h1: "How to Check Disk Space in Linux"
primary: "linux check disk space"
cluster: "System info & monitoring"
cxPrompt: "what is filling up the disk"
related: "mount-drive-linux, linux-logs-journalctl, delete-file-linux, check-memory-linux, download-files-wget-curl-linux"
updated: 2026-12-24
---

Show used and free space on every drive with `df`:

```bash
df -h
```

`Use%` tells you how full each one is. The line mounted on `/` is your main system. To find out how big one folder is:

```bash
du -sh /var/log
```

If you see "Permission denied", put `sudo` in front.

<!-- cx -->

## df or du?

| Question | Command |
|---|---|
| How full are my drives? | `df -h` |
| Which drive holds this folder, and how full is it? | `df -h /srv` |
| Show only real drives, with their type | `df -hT -x tmpfs -x devtmpfs -x squashfs` |
| How big is this folder? | `du -sh folder` |
| How big is each item in here? | `du -sh -- * \| sort -rh` |
| Which disks and partitions exist? | `lsblk` |

On Ubuntu, `/dev/loop` entries at 100% belong to snap packages. They're always full, and that's normal.

## Find what is using the space

Start at the top and look at the largest folders. `-x` stays on one drive:

```bash
sudo du -xh --max-depth=1 / | sort -rh | head -15
```

Then repeat it for the largest one, such as `/var`, until you find the cause. `ncdu` does the same with a menu that you move through with the arrow keys:

```bash
sudo apt install ncdu
sudo ncdu -x /
```

Be careful in `ncdu`: pressing `d` deletes the selected item. Start it with `sudo ncdu -r -x /` to turn deleting off.

To list single files larger than 500 MB:

```bash
sudo find / -xdev -type f -size +500M -exec ls -lh {} +
```

## Free up space safely

Check how much each of these uses before you clear it.

**Downloaded packages.** APT keeps copies that it can download again. See their size:

```bash
sudo du -sh /var/cache/apt/archives
```

If it's worth clearing, delete them:

```bash
sudo apt clean
```

**The system journal.** See its size:

```bash
journalctl --disk-usage
```

Then delete the oldest archived logs until about 500 MB of them is left:

```bash
sudo journalctl --rotate --vacuum-size=500M
```

Vacuuming only touches archived files. `--rotate` archives the current ones first, so they count too.

**Packages nothing needs any more, including old kernels.** Read the preview first:

```bash
apt-get -s autoremove
```

If the list looks right, remove them:

```bash
sudo apt autoremove
```

**Docker images and build cache.** Look at the totals:

```bash
docker system df
```

This removes stopped containers, unused networks, dangling images and unused build cache. It asks first, and it doesn't touch volumes:

```bash
docker system prune
```

Don't delete files in `/var/lib`, `/usr` or `/boot` by hand. Packages and databases depend on them.

## When df and du don't agree

If `df` says that the disk is full but `du` can't find the files, a program is probably holding deleted files open. The space comes back only when the program closes them:

```bash
sudo lsof +L1
```

[Restart the service](/how-to/systemctl-manage-services) that the list names. This is common after someone deletes a large log file by hand. Next time, empty it instead with `sudo truncate -s 0 /var/log/app.log`.

Files can also be hidden under a mount point, for example when a backup ran while its drive wasn't mounted.

## "No space left on device" with free space

The filesystem may have run out of inodes, the entries that describe files. Millions of tiny files can cause that:

```bash
df -i
```

If `IUse%` is at 100%, find the folders with the most files:

```bash
sudo du -x --inodes --max-depth=3 / | sort -rn | head
```

Mail queues, cache folders and old PHP sessions are typical causes.

## Ubuntu Server: the disk is bigger than the system

The Ubuntu Server installer often gives the system only part of the disk when it uses LVM. Check for unused space under `VFree`:

```bash
sudo vgs
df -h /
```

If there's free space and your system is on the default volume, give it the rest. This works while the server is running:

```bash
sudo lvextend -r -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
```

`-r` also grows the filesystem. Making a volume smaller again is much harder, so keep some space back if you want LVM snapshots.

## Frequently asked questions

### Why does Linux show less free space than I expect?

The ext4 filesystem reserves about 5% for root, so that the system keeps working when users fill the disk. `df` leaves that out of `Avail`. Disk makers also count in units of 1000, while `df -h` uses 1024.

### How do I check disk space on a remote server?

Run it over SSH in one line: `ssh user@server df -h`. For regular checks, let a [cron job](/how-to/cron-jobs-linux) or a monitoring tool warn you at 80%.

### How full is too full?

Act at about 80% and treat 90% as urgent. Databases, updates and logs all need room, and services can fail or damage data when a disk is completely full.
