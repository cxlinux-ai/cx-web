---
title: "Check Memory Usage in Linux: free, top and ps"
description: "Check memory usage in Linux with free, ps and top, read available vs buff/cache correctly, check swap, and find out whether the OOM killer stopped a process."
h1: "How to Check Memory Usage in Linux"
primary: "check memory in linux"
cluster: "System info & monitoring"
cxPrompt: "what is using the most memory"
related: "linux-processes, linux-logs-journalctl, linux-system-administration, linux-commands-cheat-sheet, check-disk-space-linux, kill-process-linux"
updated: 2026-12-23
---

Show total, used and available memory, then the processes using the most:

```bash
free -h
ps aux --sort=-%mem | head
```

Read the **available** column, not **free**: it's how much memory programs can still get.

<!-- cx -->

## Read the output of free

```text
               total        used        free      shared  buff/cache   available
Mem:           3.8Gi       1.2Gi       214Mi        12Mi       2.6Gi       2.4Gi
Swap:          2.0Gi          0B       2.0Gi
```

| Column | Meaning |
|---|---|
| `total` | Installed RAM visible to the kernel |
| `used` | Memory in use by programs and the kernel |
| `free` | Memory doing nothing at all |
| `buff/cache` | File cache the kernel gives back when programs need it |
| `available` | Estimate of memory free for new programs without swapping |

A low `free` figure is normal. Linux fills spare RAM with file cache to speed up disk reads. You are short of memory when `available` is low and swap use keeps growing.

## Find what is using memory

| You want | Command |
|---|---|
| Top memory users | `ps aux --sort=-%mem \| head` |
| Selected columns | `ps -eo pid,user,%mem,rss,cmd --sort=-%mem \| head` |
| Live view | `top`, then press `M` to sort by memory |
| Friendlier live view | `htop` (`sudo apt install htop`) |

`RSS` is the physical memory a process holds, in kilobytes. `VSZ` is virtual memory and is usually far larger; ignore it for this purpose. RSS counts shared libraries in every process that uses them, so the RSS values added up exceed real usage.

For a fairer per-process figure, `smem` reports PSS, which splits shared memory between the processes that share it:

```bash
sudo apt install smem
sudo smem -r -s pss -k | head
```

## Details from /proc/meminfo

`free` reads its figures from `/proc/meminfo`. Pick out the key lines:

```bash
grep -E "MemTotal|MemAvailable|SwapTotal|SwapFree" /proc/meminfo
```

## Watch memory over time

```bash
vmstat 1 5
```

This prints a line every second, five times. Watch the `si` and `so` columns (swap in and swap out). Occasional values are fine; continuously non-zero values mean the system is short of RAM and moving pages to disk.

## Check swap

```bash
swapon --show
```

No output means no swap is active, which is common on cloud and VPS images. Without swap, the kernel has no buffer when RAM runs out and the OOM killer acts sooner.

## Was a process killed for lack of memory?

When memory runs out, the kernel's OOM killer stops a process and logs it. Search the kernel log:

```bash
sudo dmesg -T | grep -i -E 'killed process|out of memory'
sudo journalctl -k | grep -i -E 'killed process|out of memory'
```

`dmesg` covers the current boot. `journalctl -k -b -1` shows the previous boot's kernel messages if the journal is kept on disk. See [journalctl](/how-to/linux-logs-journalctl).

## Common errors

**"Out of memory: Killed process 1234 (java)".** The OOM killer stopped that process. Reduce its memory limit, add RAM, or add swap, and check for a leak if it happens repeatedly.

**"fork: Cannot allocate memory".** The system couldn't start a new process. Check `free -h` and stop the largest process from the `ps` list; see [managing processes](/how-to/linux-processes).

**"htop: command not found".** It isn't installed by default on minimal systems. Run `sudo apt install htop`, or use `top`.

## Frequently asked questions

### Why is my free memory almost zero?

The kernel uses unused RAM as file cache and releases it as soon as programs need it. Check the `available` column instead.

### How much RAM does my server have?

`free -h` shows it in the `total` column of the `Mem` row. The figure is slightly below the installed amount because the kernel reserves some memory.

### Should I clear the cache?

Almost never: the kernel frees cache automatically. For benchmarking only, `sync && echo 3 | sudo tee /proc/sys/vm/drop_caches` drops it.
