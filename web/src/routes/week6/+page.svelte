<script lang="ts">
  import ResourceList from '../../lib/week6/ResourceList.svelte';
  import { isResourceList } from '../../lib/week6/resource';
  import type { Resource } from '../../lib/week6/resource';

  type LoadState = 'idle' | 'loading' | 'ready' | 'empty' | 'error'; //อธิบายสถานะการโหลดข้อมูล    
  type ErrorKind = 'http' | 'network' | 'invalid-data' | null; //อธิบายชนิดของ error ที่เกิดขึ้น
  let state: LoadState = 'idle'; //สถานะเริ่มต้นเป็น idle
  let resources: Resource[] = []; //เก็บรายการสินค้า
  let errorKind: ErrorKind = null; //เก็บชนิดของ error ที่เกิดขึ้น
  let errorMessage = ''; //เก็บข้อความ error ที่เกิดขึ้น

  async function loadResources() { //ฟังก์ชันโหลดรายการสินค้า
    state = 'loading'; //เปลี่ยนสถานะเป็น loading
    errorKind = null; //รีเซ็ตชนิดของ error
    errorMessage = ''; //รีเซ็ตข้อความ error
    let response: Response; //ประกาศตัวแปร response
    try {
      response = await fetch('/week6/resources.json'); //เรียก API เพื่อโหลดรายการสินค้า
    } catch {
      errorKind = 'network';
      errorMessage = 'เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง';
      state = 'error';
      return; //ถ้าเกิด error ในการเชื่อมต่อ ให้เปลี่ยนสถานะเป็น error และแสดงข้อความ error
    }
    if (!response.ok) {
      errorKind = 'http';
      errorMessage = 'HTTP ' + response.status + ': โหลดรายการไม่สำเร็จ';
      state = 'error';
      return;
    } //ถ้า response ไม่ ok ให้เปลี่ยนสถานะเป็น error และแสดงข้อความ error
    let payload: unknown;
    try {
      payload = await response.json(); //แปลง response เป็น JSON
    } catch {
      errorKind = 'invalid-data';
      errorMessage = 'อ่าน JSON ไม่ได้';
      state = 'error';
      return;
    } //ถ้าแปลง JSON ไม่ได้ ให้เปลี่ยนสถานะเป็น error และแสดงข้อความ error
    if (!isResourceList(payload)) {
      errorKind = 'invalid-data';
      errorMessage = 'ข้อมูลไม่ตรงรูปแบบ';
      state = 'error';
      return;
    } //ถ้า payload ไม่ตรงรูปแบบ ให้เปลี่ยนสถานะเป็น error และแสดงข้อความ error
    resources = payload;
    state = resources.length === 0 ? 'empty' : 'ready';
  } //ถ้า payload ตรงรูปแบบ ให้เก็บข้อมูลใน resources และเปลี่ยนสถานะเป็น ready หรือ empty ขึ้นอยู่กับจำนวนรายการ
</script>

<main>
  <h1>รายการสินค้า</h1>
  <button onclick={loadResources} disabled={state === 'loading'}>โหลดรายการ</button>
  {#if state === 'idle'}
    <p>กดปุ่มเพื่อโหลดรายการ</p>
  {:else if state === 'loading'}
    <p role="status">กำลังโหลด...</p>
  {:else if state === 'error'}
    <p role="alert" data-error-kind={errorKind}>{errorMessage}</p>
    <button onclick={loadResources}>ลองอีกครั้ง</button>
  {:else}
    <ResourceList items={resources} emptyText="ไม่พบรายการ" />
  {/if}
</main>
