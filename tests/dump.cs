using System;using System.Threading;using System.Windows.Automation;using System.Runtime.InteropServices;
class D{[DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
static int n=0;static void W(AutomationElement e,int d,TreeWalker w){if(n++>400||d>14)return;object p;string v="";try{var c=e.Current;if(e.TryGetCurrentPattern(ValuePattern.Pattern,out p))v=((ValuePattern)p).Current.Value;Console.WriteLine(new string(' ',d)+c.ControlType.ProgrammaticName+" id="+c.AutomationId+" cls="+c.ClassName+" name="+c.Name+" val="+v+" fw="+c.FrameworkId);if(c.ControlType==ControlType.Document&&d>0)return;}catch(Exception x){Console.WriteLine("? "+x.GetType().Name);return;}
for(var k=w.GetFirstChild(e);k!=null;k=w.GetNextSibling(k))W(k,d+1,w);}
static void Main(){for(int i=0;i<3;i++){n=0;Console.WriteLine("=== pass "+i);var h=GetForegroundWindow();W(AutomationElement.FromHandle(h),0,TreeWalker.ControlViewWalker);Thread.Sleep(4000);}
Console.WriteLine("=== raw");n=0;W(AutomationElement.FromHandle(GetForegroundWindow()),0,TreeWalker.RawViewWalker);}}
