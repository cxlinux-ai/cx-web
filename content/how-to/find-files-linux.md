---
title: "How to Find Files in Linux with find and locate"
description: "Find files in Linux by name, type, size or modification time with find, act on the results safely, and get instant whole-disk lookups with plocate."
h1: "How to Find Files in Linux"
primary: "linux find file"
cluster: "Search & text"
cxPrompt: "find every .conf file changed this week"
related: "grep-search-text-linux, delete-file-linux, view-file-linux, linux-commands-cheat-sheet, count-lines-words-linux, rename-file-linux"
updated: 2026-12-23
---

Search a directory tree by name with `find`. Quote the pattern so the shell doesn't expand it first:

```bash
find /etc -name "*.conf"
find /etc -name "*.conf" -mtime -7
```

The second line lists `.conf` files under `/etc` modified in the last 7 days.

<!-- cx -->

## Find by name and type

| You want | Command |
|---|---|
| Exact name, case-sensitive | `find / -name "nginx.conf"` |
| Name, any case | `find . -iname "readme*"` |
| Only regular files | `find /var/log -type f -name "*.log"` |
| Only directories | `find /home -type d -name "backup*"` |
| Only symbolic links | `find /usr/bin -type l` |
| Match on the full path | `find / -path "*/sites-enabled/*"` |
| Empty files or directories | `find /tmp -empty` |

`.` means the current directory. With no path, GNU find starts in the current directory.

## Find by size and time

| You want | Command |
|---|---|
| Larger than 100 MB | `find / -type f -size +100M` |
| Smaller than 1 KB | `find . -type f -size -1024c` |
| Modified in the last 7 days | `find . -mtime -7` |
| Modified more than 30 days ago | `find . -mtime +30` |
| Modified in the last 30 minutes | `find . -mmin -30` |
| Newer than another file | `find . -newer /etc/hosts` |

`-mtime` counts in 24-hour periods and `-mmin` in minutes. A minus sign means "less than", a plus sign "more than".

## Limit how deep find goes

```bash
find /etc -maxdepth 1 -name "*.conf"
```

`-maxdepth 1` checks only the directory itself, not its subdirectories. Put it straight after the path: placed after a test such as `-name`, GNU find prints a warning.

## Act on the results

Run a command on every match. Ending with `{} +` passes many files to one command, which is much faster than `\;` (one command per file):

```bash
find /etc -name "*.conf" -mtime -7 -exec ls -l {} +
find /etc/nginx -type f -exec grep -l "timeout" {} +
```

To pipe names to another program, use `-print0` with `xargs -0` so names with spaces or newlines survive (`-r` skips the command when nothing matched):

```bash
find . -name "*.log" -print0 | xargs -r -0 du -ch
```

To delete matches, always list them first and read the list:

```bash
find /var/tmp/cache -type f -mtime +30 -print
```

Only when the list is right, run the same command with `-delete` at the end:

```bash
find /var/tmp/cache -type f -mtime +30 -delete
```

Keep `-delete` last. Placed before the tests, it deletes everything find visits. See [deleting files](/how-to/delete-file-linux).

## Hide "Permission denied" noise

Searching from `/` as a normal user prints an error for every directory you can't read. Send errors away, or search as root:

```bash
find / -name "nginx.conf" 2>/dev/null
sudo find / -name "nginx.conf"
```

## Instant lookups with plocate

`find` walks the disk on every run. `plocate` searches a prebuilt index, so it answers in milliseconds. It's the standard locate tool on Ubuntu 24.04 and Debian 12 and 13:

```bash
sudo apt install plocate
sudo updatedb
plocate nginx.conf
plocate -i readme
```

The index is refreshed automatically once a day, so files created since the last update won't appear. Run `sudo updatedb` to refresh it now.

## Common errors

**"paths must precede expression".** The shell expanded an unquoted wildcard such as `*.conf` into several file names. Quote the pattern: `-name "*.conf"`.

**"Permission denied".** Your user can't read some directories. Add `2>/dev/null` to hide the messages or run the search with `sudo`.

**"could not open database".** plocate has no index yet. Run `sudo updatedb` once.

## Frequently asked questions

### What is the difference between find and locate?

`find` searches the live file system and can filter by size, time, owner and permissions. `plocate` only matches names against an index, which is much faster but can be up to a day out of date.

### How do I find files that contain a word?

`find` matches names, not contents. Use `grep -rl "word" /path`, or combine both with `-exec grep -l`. See [grep](/how-to/grep-search-text-linux).

### How do I find the largest files on a disk?

`sudo find / -xdev -type f -size +500M -exec ls -lh {} +` lists files over 500 MB. `-xdev` keeps find on one file system so it skips other mounts.
