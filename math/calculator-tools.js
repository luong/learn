'use strict';

window.mountCalculatorTools = function(evaluate) {
  const picker = document.getElementById('calculator-tool');
  const basic = document.getElementById('calculator-form');
  const form = document.getElementById('calculator-tool-form');
  const fields = document.getElementById('calculator-tool-fields');
  const output = document.getElementById('calculator-tool-result');
  const fmt = n => {
    if (!Number.isFinite(n)) throw new Error('Kết quả vượt phạm vi tính.');
    return String(Number(n.toPrecision(12)));
  };
  const number = text => evaluate(text.trim());
  const list = text => {
    const values = text.trim().split(/[\s;]+/);
    if (!text.trim() || values.length > 160) throw new Error('Nhập từ 1 đến 160 giá trị, cách nhau bằng dấu cách.');
    return values.map(number);
  };
  const equalLength = (a, b) => {
    if (a.length !== b.length) throw new Error('Hai dãy phải cùng số phần tử.');
  };
  function matrix(text, extraColumn = 0) {
    const rows = text.trim().split(/\n+/).map(list);
    if (rows.length > 4 || rows.some(row => row.length !== rows.length + extraColumn)) {
      throw new Error('Nhập ma trận vuông tối đa 4 hàng. Hệ phương trình cần thêm cột vế phải.');
    }
    return rows;
  }
  function elimination(rows, augmented) {
    let det = 1;
    for (let i = 0; i < rows.length; i++) {
      let pivot = i;
      for (let j = i + 1; j < rows.length; j++) {
        if (Math.abs(rows[j][i]) > Math.abs(rows[pivot][i])) pivot = j;
      }
      if (rows[pivot][i] === 0) return augmented ? null : 0;
      if (pivot !== i) {
        [rows[i],rows[pivot]] = [rows[pivot],rows[i]];
        det = -det;
      }
      const diagonal = rows[i][i];
      det *= diagonal;
      for (let j = i + 1; j < rows.length; j++) {
        const factor = rows[j][i] / diagonal;
        rows[j][i] = 0;
        for (let k = i + 1; k < rows[j].length; k++) rows[j][k] -= factor * rows[i][k];
      }
    }
    if (!augmented) return det;
    const solution = Array(rows.length).fill(0);
    for (let i = rows.length - 1; i >= 0; i--) {
      let value = rows[i][rows.length];
      for (let j = i + 1; j < rows.length; j++) value -= rows[i][j] * solution[j];
      solution[i] = value / rows[i][i];
    }
    return solution;
  }
  const tools = {
    quadratic: {
      fields:[['Hệ số a b c','1 -5 6']],
      run(text){
        const values=list(text);
        if(values.length!==3)throw new Error('Nhập đúng 3 hệ số.');
        const [a,b,c]=values;
        if(a===0)return b===0?(c===0?'Vô số nghiệm':'Vô nghiệm'):'x = '+fmt(-c/b);
        const delta=b*b-4*a*c;
        if(delta===0)return 'Nghiệm kép: x = '+fmt(-b/(2*a));
        if(delta<0)return `x = ${fmt(-b/(2*a))} ± ${fmt(Math.sqrt(-delta)/Math.abs(2*a))}i`;
        const first=(-b-(b<0?-1:1)*Math.sqrt(delta))/2;
        return [first/a,c/first].sort((x,y)=>x-y).map((x,i)=>`x${i+1} = ${fmt(x)}`).join('\n');
      }
    },
    linear:{
      fields:[['Hệ số và vế phải, mỗi phương trình một dòng','2 1 5\n1 -1 1',true]],
      run(text){
        const solution=elimination(matrix(text,1),true);
        return solution?solution.map((v,i)=>`x${i+1} ≈ ${fmt(v)}`).join('\n'):'Hệ không có nghiệm duy nhất.';
      }
    },
    matrix:{
      fields:[['Ma trận vuông, mỗi hàng một dòng','1 2\n3 4',true]],
      run:text=>'Định thức ≈ '+fmt(elimination(matrix(text),false))
    },
    vector:{
      fields:[['Vectơ u','1 2 3'],['Vectơ v','4 5 6']],
      run(u,v){
        const a=list(u),b=list(v);equalLength(a,b);
        const dot=a.reduce((sum,x,i)=>sum+x*b[i],0);
        return `u · v = ${fmt(dot)}\n‖u‖ ≈ ${fmt(Math.hypot(...a))}\n‖v‖ ≈ ${fmt(Math.hypot(...b))}`;
      }
    },
    complex:{
      fields:[['Số thứ nhất: phần thực và phần ảo','1 2'],['Số thứ hai: phần thực và phần ảo','3 -4']],
      run(u,v){
        const x=list(u),y=list(v);
        if(x.length!==2||y.length!==2)throw new Error('Nhập hai thành phần cho mỗi số phức.');
        const [a,b]=x,[c,d]=y;
        const z=(r,i)=>`${fmt(r)} ${i<0?'−':'+'} ${fmt(Math.abs(i))}i`;
        const abs=c*c+d*d;
        return `Tổng: ${z(a+c,b+d)}\nHiệu: ${z(a-c,b-d)}\nTích: ${z(a*c-b*d,a*d+b*c)}\nThương: ${abs===0?'không xác định':z((a*c+b*d)/abs,(b*c-a*d)/abs)}`;
      }
    },
    statistics:{
      fields:[['Dữ liệu cách nhau bằng dấu cách','1 2 3 4 5',true]],
      run(text){
        const data=list(text).sort((a,b)=>a-b),n=data.length;
        const sum=data.reduce((a,b)=>a+b,0),mean=sum/n;
        const variance=data.reduce((a,b)=>a+(b-mean)**2,0);
        const mid=Math.floor(n/2);
        const median=n%2?data[mid]:(data[mid-1]+data[mid])/2;
        return `Số lượng: ${n}\nTổng: ${fmt(sum)}\nTrung bình: ${fmt(mean)}\nTrung vị: ${fmt(median)}\nĐộ lệch chuẩn tổng thể: ${fmt(Math.sqrt(variance/n))}`+
          (n>1?`\nĐộ lệch chuẩn mẫu: ${fmt(Math.sqrt(variance/(n-1)))}`:'');
      }
    },
    table:{
      fields:[['f(x)','x^2-2*x'],['Điểm đầu, điểm cuối, bước','-2 2 1']],
      run(expression,text){
        const values=list(text);
        if(values.length!==3)throw new Error('Nhập điểm đầu, điểm cuối và bước.');
        const [start,end,step]=values,count=Math.floor((end-start)/step+1e-10)+1;
        if(step===0||count<1||count>50)throw new Error('Bước phải khác 0 và bảng có từ 1 đến 50 dòng.');
        return ['x | f(x)',...Array.from({length:count},(_,i)=>{
          const x=start+step*i;
          try{return fmt(x)+' | '+fmt(evaluate(expression,x));}
          catch{return fmt(x)+' | Không xác định';}
        })].join('\n');
      }
    },
    calculus:{
      fields:[['f(x)','x^2'],['Điểm x tính đạo hàm','2'],['Cận dưới và cận trên','0 3']],
      run(expression,point,bounds){
        const x=number(point),values=list(bounds);
        if(values.length!==2)throw new Error('Nhập đúng hai cận.');
        const [a,b]=values,f=t=>evaluate(expression,t),h=1e-5*Math.max(1,Math.abs(x));
        const derivative=(f(x+h)-f(x-h))/(2*h);
        const segments=256,step=(b-a)/segments;
        let total=f(a)+f(b);
        for(let i=1;i<segments;i++)total+=(i%2?4:2)*f(a+i*step);
        return `Đạo hàm tại x ≈ ${fmt(derivative)}\nTích phân ≈ ${fmt(total*step/3)}`;
      }
    },
    base:{
      fields:[['Số nguyên cần đổi','FF'],['Hệ cơ số nguồn (2, 8, 10 hoặc 16)','16']],
      run(text,radix){
        const bases={2:/^[01]+$/,8:/^[0-7]+$/,10:/^\d+$/,16:/^[0-9a-f]+$/i};
        const prefixes={2:'0b',8:'0o',10:'',16:'0x'};
        const base=radix.trim(),source=text.trim(),negative=source.startsWith('-'),digits=source.replace(/^[+-]/,'');
        if(!Object.hasOwn(bases,base)||!bases[base].test(digits))throw new Error('Số nguyên không hợp lệ trong hệ cơ số này.');
        const value=BigInt(prefixes[base]+digits)*(negative?-1n:1n);
        return [2,8,10,16].map(b=>`Hệ ${b}: ${value.toString(b).toUpperCase()}`).join('\n');
      }
    }
  };
  picker.addEventListener('change',()=>{
    const tool=tools[picker.value];
    basic.hidden=!!tool;
    form.hidden=!tool;
    fields.replaceChildren();
    output.value='';
    if(!tool)return;
    for(const [name,example,multiline] of tool.fields){
      const label=document.createElement('label');
      label.textContent=name;
      const input=document.createElement(multiline?'textarea':'input');
      input.value=example;
      input.required=true;
      input.maxLength=320;
      input.autocomplete='off';
      if(multiline)input.rows=3;
      label.append(input);
      fields.append(label);
    }
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    try{output.value=tools[picker.value].run(...[...fields.querySelectorAll('input,textarea')].map(input=>input.value));}
    catch(error){output.value=error.message;}
  });
};
