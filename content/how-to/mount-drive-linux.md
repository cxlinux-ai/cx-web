---
title: "How to Mount a Drive on Linux (and Keep It Mounted)"
description: "Mount a drive on Linux: identify the disk with lsblk, format only a new empty disk, mount it, add a safe /etc/fstab entry with UUID and nofail, and unmount it."
h1: "How to Mount a Drive on Linux"
primary: "linux mount"
cluster: "Storage"
cxPrompt: "mount the new 2TB disk at /data"
related: "linux-backups, linux-system-administration, ubuntu-server-setup, linux-commands-cheat-sheet, check-disk-space-linux"
updated: 2026-12-23
---

Find the disk with `lsblk`, create an empty directory as the mount point, then mount the disk's filesystem there. This works for a disk or partition that already has a filesystem.

```bash
lsblk -f
sudo mkdir -p /data
sudo mount /dev/sdb1 /data
df -h /data
```

<!-- cx -->

## Identify the right disk

```bash
lsblk -o NAME,SIZE,MODEL,SERIAL,FSTYPE,LABEL,UUID,MOUNTPOINTS
sudo blkid
```

This lists every disk and partition with its size, model, serial number, filesystem type, label, UUID and current mount point. Pick the new disk by its size and serial number and by the fact that nothing is mounted from it. Names like `/dev/sdb`, `/dev/vdb` or `/dev/nvme1n1` depend on the hardware and can change between boots, which is why the permanent setup below uses the UUID.

An empty `FSTYPE` means no filesystem was recognised, not that the disk is empty: a disk can hold raw data that `lsblk` can't identify. Before formatting, confirm from where the disk came from (a volume you just created in your provider's console, a new drive you just installed) that it holds nothing you need.

## Format a new, empty disk

Formatting erases everything on the target. Only do this to a disk you have confirmed is new and holds nothing you need, and double-check the device name; formatting the wrong one destroys its data.

```bash
sudo mkfs.ext4 -L data /dev/sdb
```

This puts an ext4 filesystem on the whole disk with the label `data`. If `mkfs` warns that the device already contains a filesystem or partition table, answer **no** and recheck: the disk isn't empty. No warning does not prove the disk is empty, because `mkfs` doesn't recognise every kind of existing data.

Then mount it. For a whole-disk filesystem use `/dev/sdb`, for a partition `/dev/sdb1`:

```bash
sudo mount /dev/sdb /data
sudo chown "$USER": /data
```

The `chown` lets your user write to the new filesystem, which is owned by root when created.

## Mount it at every boot with /etc/fstab

First get the filesystem's UUID. Query the same device you mounted: `/dev/sdb1` for a partition, `/dev/sdb` for a whole-disk filesystem:

```bash
sudo blkid -s UUID -o value /dev/sdb1
```

Then add one line to `/etc/fstab`, using that UUID:

```text
UUID=0a1b2c3d-1111-2222-3333-444455556666  /data  ext4  defaults,nofail  0  2
```

| Field | Meaning |
|---|---|
| `UUID=...` | Which filesystem, independent of the device name |
| `/data` | Mount point |
| `ext4` | Filesystem type |
| `defaults,nofail` | Normal options; `nofail` lets the server boot even if the disk is missing |
| `0` | Not used by `dump`; leave it 0 |
| `2` | Check this filesystem at boot after the root filesystem |

Back up the file before editing it:

```bash
sudo cp /etc/fstab /etc/fstab.bak
sudo nano /etc/fstab
```

## Test fstab before rebooting

A broken fstab line can stop the server from booting. Check it while you still have a working session:

```bash
sudo findmnt --verify
sudo systemctl daemon-reload
sudo umount /data
sudo mount -a
findmnt /data
```

`findmnt --verify` reports syntax errors and unknown UUIDs. `mount -a` mounts everything in fstab; if `findmnt /data` shows the disk afterwards, the line works. Fix any error now, or restore `/etc/fstab.bak`.

## Unmount a drive

```bash
sudo umount /data
```

If it says **target is busy**, a process still has a file open there, or a shell's current directory is inside it. Find it:

```bash
sudo lsof +f -- /data
sudo fuser -vm /data
```

Close those programs or `cd` out of the directory, then unmount again.

## USB drives, exFAT and NTFS

Current Ubuntu and Debian kernels read and write exFAT directly; install `exfatprogs` if you also need to format or check exFAT. For FAT and exFAT, which have no Linux permissions, set the owner when mounting:

```bash
sudo mkdir -p /mnt/usb
sudo mount -o uid="$(id -u)",gid="$(id -g)" /dev/sdc1 /mnt/usb
```

For NTFS disks from Windows, the `ntfs-3g` package is the most widely used driver:

```bash
sudo apt install -y ntfs-3g
sudo mount -t ntfs-3g /dev/sdc1 /mnt/usb
```

## Common errors

**"wrong fs type, bad option, bad superblock".** The device has no filesystem, you named the disk instead of its partition (or the reverse), or a driver is missing. Check `lsblk -f` for the exact device and type.

**"mount point does not exist".** Create the directory first with `sudo mkdir -p /data`.

**The server drops into emergency mode at boot.** An fstab entry points to a missing disk without `nofail`, or has a typo. Log in from the console, fix or comment out the line, and reboot.

## Frequently asked questions

### Do I have to partition a new disk?

No. A filesystem on the whole disk works fine for a data disk. Create a partition with `parted` or `fdisk` if other tools or operating systems need to recognise the layout.

### Why won't a Windows NTFS disk mount read-write?

Windows left it in a hibernated or "fast startup" state. Shut Windows down fully, or disable fast startup, then mount again.

### How do I see all mounted filesystems?

Run `findmnt` for a tree of mounts, or `df -h` for sizes and free space.
