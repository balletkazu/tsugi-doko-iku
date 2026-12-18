// Keep the JPEG image bitstream and drop application/comment headers before upload.
export function jpegWithoutMetadata(bytes){
  if(bytes[0]!==255||bytes[1]!==216)throw new Error('JPEGを準備できませんでした。');
  const chunks=[bytes.subarray(0,2)];
  let start=2;
  while(start+4<bytes.length&&bytes[start]===255){
    const marker=bytes[start+1];
    if(marker===218){chunks.push(bytes.subarray(start));return new Blob(chunks,{type:'image/jpeg'});}
    const length=bytes[start+2]*256+bytes[start+3],end=start+2+length;
    if(length<2||end>bytes.length)break;
    if((marker<224||marker>239)&&marker!==254)chunks.push(bytes.subarray(start,end));
    start=end;
  }
  throw new Error('JPEGを準備できませんでした。');
}

export async function accountPhoto(file,alt){
  if(!file?.size)return null;
  if(file.size>20*1024*1024||!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type))
    throw new Error('JPEG、PNG、WebP、AVIFの写真を1枚、20MBまで選べます。');
  let image;
  try{image=await createImageBitmap(file);}catch{throw new Error('この写真を読み込めませんでした。');}
  try{
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d',{alpha:false});
    for(const [size,quality] of [[1200,.82],[1000,.75],[850,.66],[650,.60]]){
      const scale=Math.min(1,size/Math.max(image.width,image.height));
      canvas.width=Math.max(1,Math.round(image.width*scale));
      canvas.height=Math.max(1,Math.round(image.height*scale));
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const encoded=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
      if(!encoded)break;
      const blob=jpegWithoutMetadata(new Uint8Array(await encoded.arrayBuffer()));
      if(blob.size>245760)continue;
      const data=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>reject(new Error('写真を準備できませんでした。'));
        reader.readAsDataURL(blob);
      });
      return {jpeg:data.slice(data.indexOf(',')+1),width:canvas.width,height:canvas.height,alt};
    }
    throw new Error('添付できる大きさに縮められませんでした。');
  }finally{image.close();}
}
